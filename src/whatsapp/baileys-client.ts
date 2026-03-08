import { EventEmitter } from "node:events";
import { join } from "node:path";
import type { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";

const AUTH_DIR = join(process.cwd(), "auth_info");

// Logger configurable para Baileys (silent por defecto, debug con DEBUG=true)
const logger = pino({
  level: process.env.DEBUG === "true" ? "debug" : "silent",
});

export interface WaMessage {
  key: {
    remoteJid: string;
    fromMe: boolean;
    id: string;
  };
  message?: {
    conversation?: string;
    extendedTextMessage?: {
      text: string;
    };
    imageMessage?: {
      caption?: string;
      mimetype?: string;
      [key: string]: unknown;
    };
    videoMessage?: {
      caption?: string;
      mimetype?: string;
      [key: string]: unknown;
    };
    audioMessage?: {
      [key: string]: unknown;
    };
    documentMessage?: {
      [key: string]: unknown;
    };
  };
  pushName?: string;
}

export class BaileysClient extends EventEmitter {
  private sock: WASocket | null = null;
  private connected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private sessionCleared = false;
  private usePairingCode = false;
  private phoneNumber: string | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;

  /**
   * Conecta al cliente de WhatsApp
   * @param options - Opciones de conexión
   * @param options.usePairingCode - Usar código de emparejamiento en lugar de QR
   * @param options.phoneNumber - Número de teléfono para pairing code (formato: 5491155555555)
   */
  async connect(options?: { usePairingCode?: boolean; phoneNumber?: string }) {
    if (this.sock) return;

    this.usePairingCode = options?.usePairingCode ?? false;
    this.phoneNumber = options?.phoneNumber ?? null;

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

    const { version } = await fetchLatestBaileysVersion();

    this.sock = makeWASocket({
      auth: state,
      logger,
      version,
      browser: ["Wa Muebles Bot", "Chrome", "1.0.0"],
      syncFullHistory: false,
      connectTimeoutMs: 60000,
      keepaliveIntervalMs: 30000,
    });

    this.sock.ev.on("creds.update", saveCreds);

    this.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      // Manejar QR code o pairing code
      if (qr) {
        if (this.usePairingCode && this.phoneNumber && this.sock) {
          try {
            console.log("\n📱 Generando código de emparejamiento...\n");
            const code = await this.sock.requestPairingCode(this.phoneNumber);
            console.log(`🔑 Tu código de emparejamiento es: ${code}\n`);
            console.log("👉 Pasos:");
            console.log("   1. Abre WhatsApp en tu teléfono");
            console.log("   2. Ve a Configuración → Dispositivos vinculados");
            console.log("   3. Toca 'Vincular dispositivo'");
            console.log(
              `   4. Toca 'Vincular con código' e ingresa: ${code}\n`,
            );
            this.emit("pairing-code", code);
          } catch (error) {
            console.error(
              "❌ Error generando código de emparejamiento:",
              error,
            );
            console.log("🔄 Cambiando a modo QR...\n");
            qrcode.generate(qr, { small: true });
          }
        } else {
          console.log("\n📱 Escanea el código QR con WhatsApp:\n");
          qrcode.generate(qr, { small: true });
          console.log(
            "\n👆 Abre WhatsApp → Dispositivos vinculados → Vincular dispositivo\n",
          );
          this.emit("qr", qr);
        }
      }

      if (connection === "close") {
        const reason = (lastDisconnect?.error as Boom)?.output?.statusCode;
        const shouldReconnect = reason !== DisconnectReason.loggedOut;

        this.connected = false;

        // Error 428 = pairing code required, necesita QR fresco
        if (reason === 428) {
          if (!this.sessionCleared) {
            console.log(
              "\n⚠️ WhatsApp requiere nuevo emparejamiento. Eliminando sesión antigua...\n",
            );
            const { rmSync, existsSync } = require("node:fs");
            // Eliminar completamente la carpeta auth_info
            if (existsSync(AUTH_DIR)) {
              rmSync(AUTH_DIR, { recursive: true, force: true });
            }
            this.sessionCleared = true;
            this.reconnectAttempts = 0;
            this.sock = null;
            console.log(
              "🔄 Esperando 5 segundos antes de reiniciar la conexión...\n",
            );
            // Esperar más tiempo para que WhatsApp limpie el estado del servidor
            setTimeout(
              () =>
                this.connect({
                  usePairingCode: this.usePairingCode,
                  phoneNumber: this.phoneNumber || undefined,
                }),
              5000,
            );
          } else {
            // Ya limpiamos la sesión, pero sigue fallando
            this.reconnectAttempts++;
            console.log(
              `\n⚠️ Intento ${this.reconnectAttempts}/3 después de limpiar sesión...\n`,
            );
            if (this.reconnectAttempts >= 3) {
              console.log(
                "\n❌ Error persistente. Esto puede ser un problema temporal de WhatsApp.\n",
              );
              console.log("Soluciones:");
              console.log("1. Espera 5-10 minutos e intenta de nuevo");
              console.log(
                "2. Prueba sin pairing code: unset PHONE_NUMBER && yarn bot",
              );
              console.log(
                "3. Verifica que tu número esté bien: " +
                  (this.phoneNumber || "N/A"),
              );
              console.log("\n");
              process.exit(1);
            }
            // Esperar progresivamente más tiempo
            setTimeout(
              () =>
                this.connect({
                  usePairingCode: this.usePairingCode,
                  phoneNumber: this.phoneNumber || undefined,
                }),
              this.reconnectAttempts * 5000,
            );
          }
          return;
        }

        if (
          shouldReconnect &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.reconnectAttempts++;
          console.log(
            `🔄 Reconectando (intento ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`,
          );
          setTimeout(() => {
            this.sock = null;
            this.connect();
          }, 3000);
        } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.log(
            "\n❌ Máximo de reintentos alcanzado. Por favor reinicia el bot.\n",
          );
          process.exit(1);
        } else {
          console.log(
            "❌ Sesión cerrada. Elimina la carpeta auth_info/ y reinicia el bot.",
          );
        }
      } else if (connection === "open") {
        console.log("\n✅ Conectado a WhatsApp!\n");
        this.connected = true;
        this.reconnectAttempts = 0;
        this.sessionCleared = false;
        this.startHealthCheck();
        this.emit("connected");
      }
    });

    this.sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        if (!msg.key.fromMe) {
          this.emit("message", msg);
        }
      }
    });
  }

  async sendText(jid: string, text: string) {
    if (!this.sock) throw new Error("No conectado");
    await this.sock.sendMessage(jid, { text });
  }

  async disconnect() {
    this.stopHealthCheck();
    if (this.sock) {
      this.sock.end(undefined);
      this.sock = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  getJid(): string | undefined {
    return this.sock?.user?.id;
  }

  /**
   * Inicia health check periódico para mantener la conexión activa
   * Realiza un ping cada 30 segundos
   */
  private startHealthCheck() {
    // Limpiar interval anterior si existe
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    // Health check cada 30 segundos
    this.healthCheckInterval = setInterval(async () => {
      if (this.sock && this.connected) {
        try {
          // Enviar presencia para mantener conexión activa
          await this.sock.sendPresenceUpdate("available");
          if (process.env.DEBUG === "true") {
            console.log("🏥 Health check: OK");
          }
        } catch (error) {
          console.warn("⚠️ Health check falló:", error);
        }
      }
    }, 30000); // 30 segundos
  }

  /**
   * Detiene el health check
   */
  private stopHealthCheck() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }
}

let clientInstance: BaileysClient | null = null;

export function getClient(): BaileysClient {
  if (!clientInstance) {
    clientInstance = new BaileysClient();
  }
  return clientInstance;
}
