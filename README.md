# 🪑 Wa Muebles Bot

Bot inteligente de WhatsApp para JR Muebles, potenciado por IA (RAG) para responder preguntas sobre productos, precios y disponibilidad.

## 📋 Características

- 🤖 **Respuestas automáticas** usando RAG (Retrieval-Augmented Generation)
- 💾 **Memoria conversacional** persistente con resúmenes automáticos
- 👤 **Transferencia a humano** cuando el cliente lo solicita
- 🚫 **Sistema de blacklist** para números no deseados
- 📊 **Panel administrativo** con estadísticas y gestión
- 📝 **Comandos de usuario** (/help, /reset, /humano)
- 🔍 **Búsqueda semántica** en base de conocimiento vectorial

## 🛠️ Tecnologías

- **Runtime:** [Bun](https://bun.sh/) v1.1+
- **WhatsApp:** [@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys) v7.0 + qrcode-terminal
- **IA/LLM:** [LangChain](https://js.langchain.com/) + Google Gemini / Groq
- **Base de Datos:** SQLite (better-sqlite3)
- **Vector DB:** LanceDB
- **Embeddings:** Google Gemini

## 📦 Instalación

### Prerrequisitos

- Bun 1.1 o superior
- Node.js 18+ (para dependencias)
- Cuenta de WhatsApp (para escanear QR)

### Pasos

1. **Clonar el repositorio**

```bash
git clone <repo-url>
cd wa_muebles
```

1. **Instalar dependencias**

```bash
bun install
```

1. **Configurar variables de entorno**

Crea un archivo `.env` en la raíz del proyecto:

```env
# API Keys (usa una de las dos opciones)
GOOGLE_API_KEY=tu_api_key_aquí
# o
GROQ_API_KEY=tu_api_key_aquí
```

1. **Ejecutar migraciones de base de datos**

```bash
bun run migrate
```

1. **Ingerir documentos (base de conocimiento)**

```bash
# Para archivos PDF
bun run ingest pdf ./docs/catalogo_muebles.pdf

# Para archivos de texto
bun run ingest text ./docs/productos.txt
```

## 🚀 Uso

### Iniciar el Bot de WhatsApp

#### Opción 1: Con Código QR (recomendado para primera vez)

```bash
bun run bot
```

Al ejecutar por primera vez, aparecerá un código QR en la terminal. Escanéalo con WhatsApp:

1. Abre WhatsApp en tu teléfono
2. Ve a **Configuración → Dispositivos vinculados**
3. Toca **Vincular dispositivo**
4. Escanea el QR que aparece en la terminal

#### Opción 2: Con Código de Emparejamiento (más confiable)

Si el QR no funciona, puedes usar un código de 8 dígitos:

```bash
# Establece tu número de teléfono (sin espacios ni guiones)
export PHONE_NUMBER="593987868889"  # Ejemplo: 54 9 11 5555-5555

# Inicia con pairing code
bun run bot
```

El bot mostrará un código de 8 dígitos. Ingrésalo en WhatsApp:

1. Abre WhatsApp en tu teléfono
2. Ve a **Configuración → Dispositivos vinculados**
3. Toca **Vincular dispositivo**
4. Toca **Vincular con número de teléfono**
5. Ingresa el código de 8 dígitos que aparece en la terminal

El bot quedará conectado y empezará a responder mensajes automáticamente.

### Modo Debug

Para ver logs detallados de conexión (útil para troubleshooting):

```bash
DEBUG=true bun run bot
```

### Panel de Administración

El CLI de administración permite gestionar el bot sin necesidad de interfaz gráfica.

#### Ver estadísticas

```bash
bun run admin stats
```

Muestra:

- 📵 Números bloqueados
- 👥 Usuarios únicos
- 💬 Mensajes totales
- 📅 Mensajes del día

#### Gestión de Blacklist

```bash
# Ver lista de números bloqueados
bun run admin list

# Agregar número a blacklist
bun run admin add +5491155555555

# Eliminar número de blacklist
bun run admin remove +5491155555555
```

#### Gestión de Atención Humana

Cuando un cliente necesita atención personalizada:

```bash
# Activar atención humana (la IA deja de responder)
bun run admin human +5491155555555

# Liberar cliente (la IA retoma la atención)
bun run admin release +5491155555555
```

💡 **Nota:** La atención humana se libera automáticamente después de 4 días si no se hace manualmente.

#### Ver todos los comandos

```bash
bun run admin help
```

### Comandos del Usuario (WhatsApp)

Los clientes pueden usar estos comandos en la conversación:

- `/help` - Muestra la ayuda con comandos disponibles
- `/reset` - Limpia el historial de conversación y empieza de nuevo
- `/humano` - Solicita atención de un agente humano

## 📁 Estructura del Proyecto

```
wa_muebles/
├── src/
│   ├── whatsapp/          # Integración con WhatsApp
│   │   ├── baileys-client.ts      # Cliente de Baileys
│   │   ├── message-handler.ts     # Manejo de mensajes
│   │   └── __tests__/             # Pruebas unitarias
│   ├── database/          # Capa de datos
│   │   ├── db.ts                  # Conexión SQLite
│   │   ├── memory-manager.ts      # Gestión de memoria conversacional
│   │   ├── blacklist.service.ts   # Servicio de blacklist
│   │   └── migrations/            # Migraciones de BD
│   ├── cli/               # Herramientas CLI
│   │   ├── admin.ts               # Panel de administración
│   │   ├── ingest.ts              # Ingesta de documentos
│   │   └── migrate.ts             # Ejecutor de migraciones
│   ├── integrations/      # Integraciones
│   │   └── whatsapp-rag.ts        # Integración WhatsApp + RAG
│   ├── rag-engine.ts      # Motor RAG con LangChain
│   ├── retriever.ts       # Recuperador de vectores
│   └── embeddings.ts      # Generación de embeddings
├── docs/                  # Documentación técnica
│   └── ARQUITECTURA.md    # Diagramas y arquitectura
├── bot.ts                 # Punto de entrada del bot
└── package.json
```

## 🧪 Testing

Ejecutar todas las pruebas:

```bash
bun test
```

Ejecutar pruebas específicas:

```bash
# Pruebas del message handler
bun test src/whatsapp/__tests__/message-handler.test.ts

# Pruebas del cliente de Baileys
bun test src/whatsapp/__tests__/baileys-client.test.ts
```

Ver cobertura:

```bash
bun test --coverage
```

## 🔧 Desarrollo

### Linting y Formato

```bash
# Verificar formato
bun run lint

# Corregir formato automáticamente
bun run format

# Verificar y aplicar correcciones
bun run check
```

### Scripts Disponibles

| Script | Comando | Descripción |
|--------|---------|-------------|
| `bot` | `bun run bot` | Inicia el bot de WhatsApp |
| `reset-session` | `bun run reset-session` | Limpia la sesión de WhatsApp (útil para error 428) |
| `admin` | `bun run admin <cmd>` | CLI de administración |
| `ingest` | `bun run ingest <type> <file>` | Ingesta documentos a la BD vectorial |
| `migrate` | `bun run migrate` | Ejecuta migraciones de BD |
| `test` | `bun test` | Ejecuta pruebas unitarias |
| `lint` | `bun run lint` | Verifica el código con Biome |
| `format` | `bun run format` | Formatea el código |

## 📊 Base de Datos

El bot usa SQLite con las siguientes tablas:

- **`blacklist`** - Números bloqueados
- **`user_contexts`** - Contextos de usuario (resúmenes, estado de atención humana)
- **`chat_messages`** - Historial completo de mensajes
- **`auth_sessions`** - Sesiones de autenticación de WhatsApp
- **`migrations`** - Control de versiones de BD

## 🔐 Variables de Entorno

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `GOOGLE_API_KEY` | No* | API key de Google Gemini |
| `GROQ_API_KEY` | No* | API key de Groq |
| `PHONE_NUMBER` | No | Número de teléfono para pairing code (formato: 5491155555555) |
| `DEBUG` | No | Habilita logs detallados si es `true` |

*Al menos una API key (Google o Groq) es requerida

## 📖 Documentación Adicional

- [Arquitectura del Sistema](./docs/ARQUITECTURA.md) - Diagramas de arquitectura, secuencia y casos de uso

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📝 Licencia

ISC

## ⚠️ Troubleshooting

### Connection Terminated / Error de Conexión (Error 428)

Si ves el error `Connection Terminated` con razón `428` repitiéndose:

**⚠️ Solución recomendada:**

1. **Detén el bot completamente** (presiona `Ctrl+C`)

2. **Limpia la sesión corrupta:**
   ```bash
   # Opción 1: Usa el comando npm
   bun run reset-session

   # Opción 2: Usa el script helper
   ./reset-session.sh

   # Opción 3: Elimina manualmente
   rm -rf auth_info/
   ```

3. **Reinicia el bot con Pairing Code (más confiable):**
   ```bash
   export PHONE_NUMBER="5491155555555"
   bun run bot
   ```
   El bot generará un código de 8 dígitos que puedes ingresar en WhatsApp.

4. **Alternativa: Reinicia con QR:**
   ```bash
   bun run bot
   ```
   Escanea el QR que aparecerá en la terminal.

**¿Por qué pasa esto?**
- El error 428 significa que WhatsApp requiere un nuevo emparejamiento
- Esto ocurre cuando la sesión expiró, se corrompió, o es la primera vez
- La sesión debe eliminarse **antes** de reiniciar el bot

**Nuevas mejoras implementadas:**
- ✅ El bot ahora tiene health checks automáticos cada 30 segundos
- ✅ Soporte para pairing code como alternativa al QR
- ✅ Mejor manejo de desconexiones con reintentos inteligentes
- ✅ Modo debug disponible con `DEBUG=true`

**Notas:**
- Los warnings sobre `ws.WebSocket` son normales y no afectan el funcionamiento
- Si el QR no aparece después de limpiar, prueba con pairing code
- El pairing code es generalmente más confiable que el QR

### El bot no responde mensajes

- Verifica que el QR esté escaneado correctamente
- Revisa que la sesión no haya expirado (carpeta `auth_info/`)
- Verifica los logs en la consola
- Asegúrate de que el número no esté en blacklist

### Error de API Key

- Asegúrate de tener configurada `GOOGLE_API_KEY` o `GROQ_API_KEY` en `.env`
- Verifica que la API key sea válida y tenga créditos disponibles
- Si usas Google Gemini, activa la API en Google Cloud Console

### Base de datos bloqueada

- Cierra todas las instancias del bot
- Si persiste, elimina los archivos `.db-shm` y `.db-wal`
- Ejecuta las migraciones nuevamente: `bun run migrate`

### El bot responde a números bloqueados

- Verifica que el número esté en la blacklist: `bun run admin list`
- Agrega el número manualmente: `bun run admin add <numero>`
- Reinicia el bot para que los cambios surtan efecto

### No aparece el código QR

- Asegúrate de que la terminal soporte caracteres Unicode
- Prueba con otra terminal (iTerm2, Terminal.app, etc.)
- Verifica que el paquete `qrcode-terminal` esté instalado: `bun install`

---

**Hecho con ❤️ para JR Muebles**
