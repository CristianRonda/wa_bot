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

- **Runtime:** Node.js 18+ con Yarn
- **WhatsApp:** [@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys) v7.0 + qrcode-terminal
- **IA/LLM:** [LangChain](https://js.langchain.com/) + Google Gemini / Groq
- **Base de Datos:** SQLite (better-sqlite3)
- **Vector DB:** LanceDB
- **Embeddings:** Google Gemini

## 📦 Instalación

### Prerrequisitos

- Node.js 18+ y Yarn
- Cuenta de WhatsApp (para escanear QR)

### Pasos

1. **Clonar el repositorio**

```bash
git clone <repo-url>
cd wa_muebles
```

1. **Instalar dependencias**

```bash
yarn install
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
yarn run migrate
```

1. **Ingerir documentos (base de conocimiento)**

```bash
# Para un archivo PDF individual
yarn run ingest pdf ./docs/catalogo_muebles.pdf

# Para un archivo de texto individual
yarn run ingest text ./docs/productos.txt

# Para todos los PDFs en un directorio
yarn run ingest pdf --directory ./docs

# Para todos los archivos de texto en un directorio (.txt, .md)
yarn run ingest text --dir ./assets/texts
```

## 🚀 Uso

### Iniciar el Bot de WhatsApp

#### Opción 1: Con Código QR (recomendado para primera vez)

```bash
yarn run bot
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
export PHONE_NUMBER="593982737281"  # Ejemplo: 54 9 11 5555-5555

# Inicia con pairing code
yarn run bot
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
DEBUG=true yarn run bot
```

### Panel de Administración

El CLI de administración permite gestionar el bot sin necesidad de interfaz gráfica.

#### Ver estadísticas

```bash
yarn run admin stats
```

Muestra:

- 📵 Números bloqueados
- 👥 Usuarios únicos
- 💬 Mensajes totales
- 📅 Mensajes del día

#### Gestión de Blacklist

```bash
# Ver lista de números bloqueados
yarn run admin list

# Agregar número a blacklist (con nombre y razón opcionales)
# Nota: Los números se guardan SIN el símbolo '+' (formato WhatsApp)
yarn run admin add 593987868889
yarn run admin add 593987868889 "Juan Perez" "Spam"

# También acepta números con '+', se normaliza automáticamente
yarn run admin add +593987868889 "Juan Perez" "Spam"

# Eliminar número de blacklist
yarn run admin remove 593987868889

# Importar múltiples contactos desde CSV
yarn run admin import-blacklist contactos.csv

# Exportar blacklist a CSV
yarn run admin export-blacklist backup-blacklist.csv
```

**Formato del CSV para blacklist:**

```csv
phone,name,reason
593987868889,Juan Perez,Spam
593123456789,Maria Lopez,Acoso
```

> 💡 **Nota:** Los números se normalizan automáticamente (sin `+` ni `@s.whatsapp.net`) para coincidir con el formato de WhatsApp.

#### Gestión de Whitelist (Testing QA)

La whitelist permite agregar números que siempre podrán usar el bot, útil para testing:

```bash
# Ver lista de números en whitelist
yarn run admin whitelist-list

# Agregar número a whitelist
# Nota: Los números se guardan SIN el símbolo '+' (formato WhatsApp)
yarn run admin whitelist-add 593987868889 "QA Tester"

# También acepta números con '+', se normaliza automáticamente
yarn run admin whitelist-add +593987868889 "QA Tester"

# Eliminar número de whitelist
yarn run admin whitelist-remove 593987868889

# Importar múltiples testers desde CSV
yarn run admin import-whitelist qa-testers.csv

# Exportar whitelist a CSV
yarn run admin export-whitelist backup-whitelist.csv
```

**Formato del CSV para whitelist:**

```csv
phone,name
593987868889,QA Tester 1
593123456789,QA Tester 2
```

> 💡 **Nota:** Los números se normalizan automáticamente (sin `+` ni `@s.whatsapp.net`) para coincidir con el formato de WhatsApp.

💡 **Nota:** Activa el modo QA con `QA_WHITELIST_ONLY=true` en `.env` para que solo los números en whitelist puedan usar el bot.

#### Gestión de Atención Humana

Cuando un cliente necesita atención personalizada:

```bash
# Activar atención humana (la IA deja de responder)
yarn run admin human +5491155555555

# Liberar cliente (la IA retoma la atención)
yarn run admin release +5491155555555
```

💡 **Nota:** La atención humana se libera automáticamente después de 4 días si no se hace manualmente.

#### Ver todos los comandos

```bash
yarn run admin help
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
yarn test
```

Ejecutar pruebas específicas:

```bash
# Pruebas del message handler
yarn test src/whatsapp/__tests__/message-handler.test.ts

# Pruebas del cliente de Baileys
yarn test src/whatsapp/__tests__/baileys-client.test.ts
```

Ver cobertura:

```bash
yarn test --coverage
```

## 🔧 Desarrollo

### Debugging en VSCode

El proyecto incluye configuraciones de debug para VSCode en `.vscode/launch.json`. Puedes debuggear fácilmente:

**Configuraciones disponibles:**

- 🤖 **Debug Bot** - Inicia el bot de WhatsApp en modo debug
- ⚙️ **Debug Admin CLI** - Debuggea comandos admin
- 📊 **Debug Admin Stats** - Debuggea estadísticas
- 📥 **Debug Ingest (PDF/Text)** - Debuggea ingesta de documentos
- 🗄️ **Debug Migrate** - Debuggea migraciones
- 🧪 **Debug Tests** - Debuggea todas las pruebas
- 🧪 **Debug Current Test File** - Debuggea el archivo de test actual
- 💬 **Debug Chat** - Debuggea el chat RAG
- 🔧 **Debug Current File** - Debuggea cualquier archivo TypeScript

**Cómo usar:**

1. Abre VSCode
2. Ve a la pestaña "Run and Debug" (Ctrl/Cmd + Shift + D)
3. Selecciona la configuración deseada
4. Presiona F5 o clic en "Start Debugging"

**Breakpoints:**

- Coloca breakpoints en cualquier línea haciendo clic en el margen izquierdo
- El debugger se detendrá en esos puntos
- Podrás inspeccionar variables, call stack, etc.

### Linting y Formato

```bash
# Verificar formato
yarn run lint

# Corregir formato automáticamente
yarn run format

# Verificar y aplicar correcciones
yarn run check
```

### Scripts Disponibles

| Script | Comando | Descripción |
|--------|---------|-------------|
| `bot` | `yarn run bot` | Inicia el bot de WhatsApp |
| `reset-session` | `yarn run reset-session` | Limpia la sesión de WhatsApp (útil para error 428) |
| `admin` | `yarn run admin <cmd>` | CLI de administración (stats, blacklist, whitelist, human) |
| `ingest` | `yarn run ingest <type> <file\|--dir>` | Ingesta documentos o directorios a la BD vectorial |
| `migrate` | `yarn run migrate` | Ejecuta migraciones de BD |
| `test` | `yarn test` | Ejecuta pruebas unitarias |
| `lint` | `yarn run lint` | Verifica el código con Biome |
| `format` | `yarn run format` | Formatea el código |

**Comandos admin disponibles:**

- `stats [--filter=period] [--export=file.csv]` - Ver estadísticas
- `list` / `add` / `remove` - Gestión de blacklist
- `import-blacklist` / `export-blacklist` - CSV blacklist
- `whitelist-list` / `whitelist-add` / `whitelist-remove` - Gestión de whitelist
- `import-whitelist` / `export-whitelist` - CSV whitelist
- `human` / `release` - Atención humana
- `help` - Ver todos los comandos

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
   yarn run reset-session

   # Opción 2: Usa el script helper
   ./reset-session.sh

   # Opción 3: Elimina manualmente
   rm -rf auth_info/
   ```

3. **Reinicia el bot con Pairing Code (más confiable):**

   ```bash
   export PHONE_NUMBER="5491155555555"
   yarn run bot
   ```

   El bot generará un código de 8 dígitos que puedes ingresar en WhatsApp.

4. **Alternativa: Reinicia con QR:**

   ```bash
   yarn run bot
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
- Ejecuta las migraciones nuevamente: `yarn run migrate`

### El bot responde a números bloqueados

- Verifica que el número esté en la blacklist: `yarn run admin list`
- Agrega el número manualmente: `yarn run admin add <numero>`
- Reinicia el bot para que los cambios surtan efecto

### No aparece el código QR

- Asegúrate de que la terminal soporte caracteres Unicode
- Prueba con otra terminal (iTerm2, Terminal.app, etc.)
- Verifica que el paquete `qrcode-terminal` esté instalado: `yarn install`

---

**Hecho con ❤️ para JR Muebles**
