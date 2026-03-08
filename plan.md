# Plan de Implementación: Bot WhatsApp + RAG con TDD

FASE 1: Setup y Estructura Base (1-2h)

Objetivo: Configurar testing, dependencias y estructura de carpetas

Actividades:
1.1. Instalar dependencias

- @whiskeysockets/baileys (WhatsApp)
- better-sqlite3 (base de datos)
- Testing con Bun nativo (bun test)

1.2. Crear estructura de carpetas
src/
├── whatsapp/
│   ├── baileys-client.ts     # Cliente WhatsApp  
│   ├── message-handler.ts    # Procesador de mensajes
│   └── __tests__/
├── database/
│   ├── schema.sql             # Schema SQLite
│   ├── blacklist.service.ts   # CRUD blacklist
│   ├── context.service.ts     # Gestión contexto
│   └── __tests__/
├── cli/
│   └── admin.ts               # CLI para blacklist
└── integrations/
    └── whatsapp-rag.ts        # Une WhatsApp + RAG

1.3. Configurar scripts en package.json

- bun test - Ejecutar tests
- bun bot - Iniciar bot
- bun admin - CLI administración

---
FASE 2: Base de Datos con TDD (2-3h)

Objetivo: SQLite para blacklist y contexto de usuarios

TDD Ciclo:

2.1. Blacklist Service (Red → Green → Refactor)
// __tests__/blacklist.service.test.ts
test('debe agregar número a blacklist')
test('debe verificar si número está bloqueado')
test('debe listar todos los bloqueados')
test('debe eliminar número de blacklist')
test('debe retornar false para número no bloqueado')

2.2. Context Service
// __tests__/context.service.test.ts
test('debe crear nuevo contexto para usuario')
test('debe recuperar contexto existente')
test('debe actualizar window de mensajes')
test('debe actualizar summary')
test('debe limpiar contexto antiguo (>30 días)')  
test('debe manejar múltiples usuarios simultáneos')

Schema SQLite:
-- Blacklist
CREATE TABLE blacklist (
  phone TEXT PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User contexts
CREATE TABLE user_contexts (
  chat_id TEXT PRIMARY KEY,
  summary TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT,
  role TEXT, -- 'user' | 'assistant'
  content TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,  
  FOREIGN KEY (chat_id) REFERENCES user_contexts(chat_id)
);

---
FASE 3: Cliente Baileys con TDD (3-4h)

Objetivo: Conexión WhatsApp con manejo de eventos

TDD Ciclo:

3.1. Baileys Client
// __tests__/baileys-client.test.ts
test('debe inicializar conexión con QR')
test('debe reconectar automáticamente si se desconecta')
test('debe guardar credenciales en SQLite')
test('debe cargar credenciales existentes')
test('debe emitir evento al recibir mensaje')
test('debe enviar mensaje de texto correctamente')

3.2. Implementación (baileys-client.ts)

- EventEmitter para eventos custom
- Gestión de auth state en SQLite
- Auto-reconexión
- Métodos: connect(), sendText(), disconnect()

---
FASE 4: Sistema de Memoria Multi-Usuario con TDD (2-3h)

Objetivo: Adaptar memoria window+summary para múltiples chats

TDD Ciclo:

4.1. Memory Manager
// __tests__/memory-manager.test.ts
test('debe obtener contexto vacío para nuevo usuario')
test('debe agregar mensaje user y mantener window de 3')
test('debe agregar mensaje assistant')
test('debe generar summary cuando window está llena')
test('debe formatear historial para RAG')
test('debe manejar 10 usuarios simultáneos sin colisiones')

4.2. Implementación (memory-manager.ts)

- Clase MemoryManager con métodos:
  - getUserContext(chatId): Obtiene window + summary de DB
  - addMessage(chatId, role, content): Agrega mensaje
  - formatForRAG(chatId): Retorna {history, summary} para RAG
  - updateSummary(chatId): Genera nuevo summary si window llena

---
FASE 5: Integración WhatsApp + RAG con TDD (3-4h)

Objetivo: Conectar flujo completo

TDD Ciclo:

5.1. Message Handler
// __tests__/message-handler.test.ts
test('debe ignorar mensajes de números en blacklist')
test('debe ignorar mensajes propios (fromMe)')
test('debe procesar mensaje de usuario válido')
test('debe obtener contexto del usuario')
test('debe invocar RAG con contexto correcto')
test('debe guardar respuesta en memoria')
test('debe enviar respuesta por WhatsApp')
test('debe manejar errores sin crashear')

5.2. Implementación (message-handler.ts)
async function handleIncomingMessage(msg) {
  // 1. Validar: ¿Es de mí? ¿Está en blacklist?
  // 2. Obtener contexto (MemoryManager)
  // 3. Invocar RAG (reutilizar getRAGEngine)
  // 4. Guardar respuesta en memoria
  // 5. Enviar por WhatsApp
}

5.3. Integración Principal (whatsapp-rag.ts)
// __tests__/whatsapp-rag.test.ts
test('debe iniciar bot y conectar a WhatsApp')
test('debe procesar mensaje end-to-end (mock)')

---
FASE 6: CLI de Administración (1-2h)

Objetivo: CRUD de blacklist sin detener bot

Actividades:
6.1. CLI interactivo con prompts

- Ver blacklist
- Agregar número
- Eliminar número
- Ver estadísticas (total usuarios, mensajes hoy)

Implementación (cli/admin.ts)
// Usar readline/prompts para menú interactivo
// Reutilizar blacklist.service.ts

Script: bun run admin

---
FASE 7: Multimedia y Features Avanzados (2-3h)

Objetivo: Soporte para imágenes, audios, comandos

TDD Ciclo:

7.1. Multimedia Handler
// __tests__/multimedia-handler.test.ts
test('debe detectar mensaje con imagen')
test('debe ignorar multimedia por ahora (responder texto)')
test('debe descargar imagen (futuro)')

7.2. Comandos Especiales
test('debe responder a /reset limpiando contexto')
test('debe responder a /help con instrucciones')  

---
FASE 8: Deployment a VPS (1h)

Objetivo: Ejecutar en producción con PM2

Actividades:
8.1. Crear ecosystem.config.js para PM2
8.2. Setup en VPS Ubuntu

- Instalar Bun
- Clonar repo
- bun install
- pm2 start ecosystem.config.js
8.3. Escanear QR desde logs
8.4. Verificar auto-reconexión

---
Estructura Final del Proyecto

wa_muebles/
├── src/
│   ├── rag/                    # Tu código existente (sin cambios)
│   ├── rag-engine.ts
│   ├── config-ai.ts
│   └── ...
│   ├── whatsapp/
│   ├── baileys-client.ts   # Cliente WhatsApp
│   ├── message-handler.ts  # Lógica de mensajes
│   └── __tests__/
│   ├── database/
│   ├── db.ts               # Conexión SQLite
│   ├── blacklist.service.ts
│   ├── context.service.ts
│   ├── memory-manager.ts
│   └── __tests__/
│   ├── cli/
│   └── admin.ts
│   └── integrations/
│       └── whatsapp-rag.ts     # Orquestador principal
├── bot.ts                       # Entry point del bot
├── admin.ts                     # Entry point del CLI
├── package.json
└── README.md

---
Tecnologías

- Runtime: Bun
- WhatsApp: Baileys (@whiskeysockets/baileys)
- DB: better-sqlite3
- Testing: Bun test nativo
- RAG: Tu código existente (Groq + LanceDB)
- Deployment: PM2 en VPS Ubuntu

---
Orden de Ejecución (TDD estricto)

Para cada funcionalidad:

1. ✅ RED: Escribir test que falla
2. ✅ GREEN: Implementar mínimo código para pasar  
3. ✅ REFACTOR: Limpiar código
4. ✅ Repetir

---
Tiempo estimado total: 15-20 horas de desarrollo  
Entregables: Bot funcional con tests, CLI de admin, deployment en VPS │
