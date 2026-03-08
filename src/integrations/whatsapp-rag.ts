import { getClient } from "../whatsapp/baileys-client";
import { handleIncomingMessage } from "../whatsapp/message-handler";

export async function startBot() {
  console.log("🤖 Iniciando Bot WhatsApp - Wa Muebles\n");

  const phoneNumber = process.env.PHONE_NUMBER;
  const usePairingCode = !!phoneNumber;

  if (usePairingCode) {
    console.log("📱 Modo: Código de Emparejamiento");
    console.log(`📞 Número configurado: ${phoneNumber}\n`);
  } else {
    console.log("📱 Modo: Código QR\n");
  }

  console.log("🔌 Conectando con WhatsApp...\n");

  const client = getClient();

  client.on("qr", (_qr: string) => {
    if (!usePairingCode) {
      console.log("⏳ Esperando escaneo del QR...\n");
    }
  });

  client.on("pairing-code", (code: string) => {
    console.log(
      `\n⏳ Esperando que ingreses el código ${code} en WhatsApp...\n`,
    );
  });

  client.on("connected", () => {
    console.log("\n✅ Bot conectado y listo para recibir mensajes!\n");
    console.log(
      "💬 El bot responderá automáticamente a los mensajes entrantes.",
    );
    console.log("📊 Usa 'yarn admin stats' para ver estadísticas.\n");
  });

  client.on("message", async (msg) => {
    await handleIncomingMessage(msg);
  });

  await client.connect({
    usePairingCode,
    phoneNumber: phoneNumber || undefined,
  });
}

if (import.meta.main) {
  startBot().catch(console.error);
}
