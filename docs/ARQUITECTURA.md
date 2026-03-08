# Documentación Técnica - Wa Muebles Bot

## Tabla de Contenidos

1. [Arquitectura General](#arquitectura-general)
2. [Diagramas de Secuencia](#diagramas-de-secuencia)
3. [Diagramas de Clase](#diagramas-de-clase)
4. [Casos de Uso](#casos-de-uso)
5. [Flujos de Datos](#flujos-de-datos)

---

## Arquitectura General

```mermaid
flowchart TB
    subgraph WHATSAPP["WhatsApp - Usuario"]
        U[Usuario]
    end
    
    subgraph BOT["Wa Muebles Bot"]
        B[Baileys Client]
        H[Message Handler]
        M[Memory Manager]
        R[RAG Engine]
        
        subgraph DB["SQLite Database"]
            BL[Blacklist]
            UC[User Contexts]
            CM[Chat Messages]
            AS[Auth Sessions]
        end
    end
    
    U -->|Mensaje| B
    B -->|Eventos| H
    H -->|Contexto| M
    M -->|Historial| R
    R -->|Consulta| DB
    H -->|Respuesta| B
    B -->|WhatsApp| U
    
    style WHATSAPP fill:#e1f5fe
    style BOT fill:#e8f5e9
    style DB fill:#fff3e0
```

---

## Diagramas de Secuencia

### 1. Autenticación con QR

```mermaid
sequenceDiagram
    participant U as Usuario
    participant W as WhatsApp
    participant B as BaileysClient
    participant A as Auth (archivos)

    U->>B: bun run bot
    B->>A: useMultiFileAuthState()
    
    alt Existe sesión guardada
        A-->>B: Credenciales existentes
        B->>W: Conectar con sesión
        W-->>B: Conexión establecida
        B->>U: ✅ Conectado!
    else No existe sesión
        A-->>B: No hay credenciales
        B->>W: Solicitar nueva sesión
        W-->>B: QR Code generado
        B->>U: 📱 Mostrar QR en terminal
        U->>W: Escanear QR con WhatsApp
        W-->>B: Autenticación exitosa
        B->>A: saveCreds() - guardar sesión
        B->>U: ✅ Conectado!
    end
```

**Descripción del flujo:**

1. Al iniciar el bot, se verifica si existen credenciales guardadas
2. Si existen, se reconecta automáticamente sin necesidad de QR
3. Si no existen, se genera un QR que el usuario debe escanear
4. Una vez autenticado, las credenciales se guardan automáticamente
5. La próxima vez que inicie, se conectará automáticamente

---

### 2. Recepción y Procesamiento de Mensaje

```mermaid
sequenceDiagram
    participant U as Usuario
    participant W as WhatsApp
    participant B as BaileysClient
    participant H as MessageHandler
    participant M as MemoryManager
    participant R as RAG Engine
    participant D as SQLite

    U->>W: Envía mensaje de texto
    W->>B: Evento: messages.upsert
    B->>H: emit("message", msg)
    
    rect rgb(240, 248, 255)
        Note over H: Validaciones iniciales
        H->>H: ¿fromMe = true?
        alt Es mensaje propio
            H-->>B: Ignorar mensaje
        else
            H->>D: isBlacklisted(chatId)?
            D-->>H: false/true
            alt Está bloqueado
                H-->>B: Ignorar mensaje
            else Es válido
            end
        end
    end
    
    H->>H: getText(message)
    H->>H: ¿Es comando (/help, /reset)?
    
    alt Es comando
        H->>H: handleCommand()
        H->>B: sendText(respuesta)
        H-->>U: Respuesta de comando
    else Es mensaje normal
        Note over H,R: Flujo RAG
        H->>M: addMessage(chatId, "user", texto)
        M->>D: INSERT chat_messages
        
        H->>M: formatForRAG(chatId)
        M->>D: SELECT messages + context
        D-->>M: {history, summary}
        
        H->>R: ragEngine.invoke({question, history, summary})
        R->>R: 1. Embedding de pregunta
        R->>R: 2. Buscar en LanceDB
        R->>R: 3. Generar respuesta con LLM
        R-->>H: respuesta IA
        
        H->>M: addMessage(chatId, "assistant", respuesta)
        
        H->>B: sendText(chatId, respuesta)
        B->>W: Enviar mensaje WhatsApp
        H-->>U: ✅ Respuesta enviada
    end
```

**Descripción del flujo:**

1. El usuario envía un mensaje de texto
2. Baileys captura el evento y lo emite al MessageHandler
3. Se validan una serie de condiciones:
   - ¿Es mensaje propio? → Ignorar
   - ¿Está en blacklist? → Ignorar
   - ¿Es comando? → Procesar comando
   - ¿Es mensaje normal? → Procesar con RAG

---

### 3. Flujo de Memoria (Window + Summary)

```mermaid
sequenceDiagram
    participant H as Handler
    participant M as MemoryManager
    participant C as Context Service
    participant D as SQLite
    participant R as RAG (generateSummary)

    H->>M: addMessage(chatId, "user", "Quiero un sofá")

    rect rgb(230, 245, 230)
        Note over M,D: Guardar mensaje
        M->>C: addMessage()
        C->>D: INSERT chat_messages
    end

    M->>C: getMessages(chatId, window=3)
    C->>D: SELECT TOP 3 messages
    D-->>C: [msg1, msg2]
    C-->>M: mensajes

    alt mensajes.length > window (3)
        Note over M,R: Generar summary
        M->>M: formatHistory(messages)
        M->>R: generateSummary(history, currentSummary)
        R-->>M: "El cliente quiere comprar un sofá..."
        M->>C: updateSummary(chatId, newSummary)
        C->>D: UPDATE user_contexts
    end

    M-->>H: Contexto formateado para RAG
```

---

### 4. CLI de Administración

```mermaid
sequenceDiagram
    participant A as Admin CLI
    participant D as SQLite

    A->>D: Según comando
    D-->>A: Resultados
    A->>A: Formatear output

    alt admin list
        A->>D: SELECT * FROM blacklist
    else admin add <phone>
        A->>D: INSERT blacklist
    else admin remove <phone>
        A->>D: DELETE blacklist
    else admin stats
        A->>D: SELECT COUNT(*) FROM blacklist, user_contexts, chat_messages
    end
```

---

## Diagramas de Clase

### Modelo de Datos (SQLite)

```mermaid
erDiagram
    BLACKLIST {
        string phone PK
        datetime created_at
    }
    
    USER_CONTEXTS {
        string chat_id PK
        string summary
        datetime updated_at
    }
    
    CHAT_MESSAGES {
        int id PK
        string chat_id FK
        string role
        string content
        datetime created_at
    }
    
    AUTH_SESSIONS {
        int id PK
        blob session_data
        datetime updated_at
    }
    
    BLACKLIST ||--o{ USER_CONTEXTS : "referenced"
    USER_CONTEXTS ||--o{ CHAT_MESSAGES : "has"
```

### Componentes del Sistema

```mermaid
classDiagram
    class BaileysClient {
        -WASocket sock
        -bool connected
        +connect() void
        +sendText(jid, text) void
        +disconnect() void
        +on(event, callback) void
        +isConnected() bool
        +getJid() string
    }

    class MemoryManager {
        -const WINDOW_SIZE = 3
        +getUserContext(chatId) UserContext
        +addMessage(chatId, role, content) void
        +formatForRAG(chatId) RAGInput
        +updateSummary(chatId) void
    }

    class MessageHandler {
        +handleIncomingMessage(msg) bool
        +handleCommand(text, chatId) string | null
    }

    class BlacklistService {
        +addToBlacklist(phone) bool
        +removeFromBlacklist(phone) bool
        +isBlacklisted(phone) bool
        +getAllBlacklist() BlacklistRow[]
    }

    class ContextService {
        +createContext(chatId) UserContextRow
        +getContext(chatId) UserContextRow
        +addMessage(chatId, role, content) void
        +getMessages(chatId, limit) ChatMessageRow[]
        +updateSummary(chatId, summary) void
    }

    BaileysClient ..> MessageHandler: emite eventos
    MessageHandler ..> MemoryManager: gestiona contexto
    MessageHandler ..> BlacklistService: valida blacklist
    MemoryManager ..> ContextService: acceso a BD
    MemoryManager ..> RAGEngine: genera summary
```

---

## Casos de Uso

### UC1: Iniciar Bot por Primera Vez

```
ACTOR: Administrador
PRECONDICIONES: Ninguna

FLUJO:
1. Administrador ejecuta: bun run bot
2. Sistema verifica si existe sesión guardada
3. NO existe → Sistema muestra QR en terminal
4. Administrador abre WhatsApp → Escanea QR
5. WhatsApp confirma autenticación
6. Sistema guarda credenciales automáticamente
7. Sistema muestra: "✅ Conectado y listo!"

POSTCONDICIONES:
- Bot está conectado a WhatsApp
- Credenciales guardadas para reconexión automática
```

### UC2: Usuario Pregunta sobre Productos

```
ACTOR: Cliente
PRECONDICIONES: 
- Cliente no está en blacklist
- Cliente no ha sido atendido por humano recientemente

FLUJO:
1. Cliente envía: "¿Tienen sofás de color gris?"
2. Baileys recibe mensaje
3. MessageHandler valida:
   - No es mensaje propio ✓
   - No está en blacklist ✓
   - Es mensaje de texto ✓
4. MemoryManager guarda mensaje del cliente
5. MemoryManager obtiene contexto (history + summary)
6. RAG Engine:
   - Convierte pregunta a embedding
   - Busca en LanceDB (documentos de productos)
   - Genera respuesta con LangChain + Groq
7. MemoryManager guarda respuesta del bot
8. Bot envía respuesta por WhatsApp

POSTCONDICIONES:
- Mensaje guardado en historial
- Respuesta enviada al cliente
```

### UC3: Usuario Envia Comando /help

```
ACTOR: Cliente
PRECONDICIONES: Cliente envía "/help"

FLUJO:
1. Cliente envía: "/help"
2. MessageHandler detecta que startsWith("/")
3. handleCommand() procesa:
   - Reconoce comando "/help"
   - Retorna mensaje de ayuda predefinido
4. Bot envía mensaje de ayuda

POSTCONDICIONES:
- Mensaje de ayuda enviado
- NO se invoca RAG (no es necesario)
```

### UC4: Usuario Envia Comando /reset

```
ACTOR: Cliente
PRECONDICIONES: Cliente tiene historial

FLUJO:
1. Cliente envía: "/reset"
2. MessageHandler detecta comando
3. handleCommand() procesa:
   - DELETE FROM chat_messages WHERE chat_id = X
   - DELETE FROM user_contexts WHERE chat_id = X
   - Retorna confirmación
4. Bot envía: "✅ He limpiado tu historial..."

POSTCONDICIONES:
- Historial del usuario borrado
- Nueva conversación empieza desde cero
```

### UC5: Admin Bloquea Número

```
ACTOR: Administrador
PRECONDICIONES: Acceso a terminal del servidor

FLUJO:
1. Administrador ejecuta: bun run admin add +54911XXXXXXXX
2. CLI valida número
3. SQLite: INSERT INTO blacklist
4. CLI muestra: "✅ Número agregado a blacklist"

POSTCONDICIONES:
- Número bloqueado
- Todos los mensajes de ese número serán ignorados
```

### UC6: Usuario Envía Imagen (No Soportado)

```
ACTOR: Cliente
PRECONDICIONES: Cliente envía imagen

FLUJO:
1. Cliente envía imagen con caption
2. MessageHandler detecta imageMessage
3. getText() retorna null
4. Sistema responde automáticamente:
   - "¡Hola! Por ahora solo puedo atender mensajes de texto."
5. No se guarda nada en historial

POSTCONDICIONES:
- Mensaje de no soporte enviado
- No se consume credits de API
```

---

## Flujos de Datos

### Flujo Completo: Mensaje → RAG → Respuesta

```mermaid
sequenceDiagram
    participant U as Usuario
    participant H as Handler
    participant R as RAG Engine
    participant L as LanceDB
    participant G as Groq (LLM)

    U->>H: "Quiero un sofá"
    
    H->>R: invoke({question, history, summary})
    
    rect rgb(255, 250, 240)
        Note over R,L: Búsqueda vectorial
        R->>H: embedding(pregunta)
        H->>L: similaritySearch(vector)
        L-->>H: [docs: "Sofá modelo X", "Precio: $500", ...]
    end
    
    rect rgb(255, 240, 245)
        Note over R,G: Generación
        R->>G: Prompt + contexto
        G-->>R: "Sí, tenemos sofás..."
    end
    
    R-->>H: respuesta IA
    H->>U: "Sí, tenemos..."
```

---

## Tabla de Rutas/Comandos

| Script | Descripción | Ejemplo |
|--------|-------------|---------|
| `bun run bot` | Iniciar el bot de WhatsApp | - |
| `bun run admin list` | Ver blacklist | - |
| `bun run admin add <tel>` | Bloquear número | `bun run admin add +5491155555555` |
| `bun run admin remove <tel>` | Desbloquear número | `bun run admin remove +5491155555555` |
| `bun run admin stats` | Ver estadísticas | - |
| `bun run ingest pdf <path>` | Ingestar PDF | `bun run ingest pdf ./productos.pdf` |
| `bun run ingest text <path>` | Ingestar texto | `bun run ingest text ./info.txt` |
| `bun test` | Ejecutar tests | - |

---

## Constantes y Configuraciones

| Constante | Valor | Descripción |
|-----------|-------|-------------|
| `WINDOW_SIZE` | 3 | Mensajes recientes en historial |
| `SUMMARY_DAYS` | 30 | Días antes de borrar contexto |
| `AUTH_DIR` | `./auth_info` | Directorio de sesiones |
| `DB_PATH` | `./wa_muebles.db` | Archivo SQLite |
| `TABLE_NAME` | `ecuador_info` | Tabla LanceDB |

---

*Documentación generada automáticamente - Wa Muebles Bot v1.0*
