# Documentación: Sistema de Agrupación de Mensajes

## 1. Propósito y Objetivos

  Este documento describe el funcionamiento del sistema de agrupación de mensajes implementado en el "Wa Muebles Bot".

  Problema a Resolver: Los usuarios a menudo fragmentan una sola idea en múltiples mensajes de WhatsApp enviados de forma rápida (el "Efecto Ametralladora"). Procesar
  cada fragmento individualmente es ineficiente y perjudicial, ya que:

* Incrementa el número de llamadas a la API del LLM, consumiendo los límites de velocidad de Groq.
* Proporciona un contexto pobre al LLM en cada llamada, resultando en respuestas de menor calidad.
* Genera una experiencia de usuario extraña, con el bot respondiendo a medias de una idea.

  Objetivos de la Solución:

   1. Mejorar el Contexto: Unificar los mensajes fragmentados en un solo bloque de texto para que el LLM tenga la idea completa del usuario.
   2. Optimizar el Uso de API: Reducir el número de llamadas al LLM, procesando una sola vez un conjunto de mensajes.
   3. Mejorar la Experiencia de Usuario (UX): Evitar interrupciones y dar al usuario la sensación de que el bot es un "buen oyente".

## 2. Conceptos Clave

  El sistema se basa en tres conceptos principales:

* Buffer de Usuario: Por cada usuario que inicia una conversación, se crea un "buffer" o área de almacenamiento temporal en la memoria del bot. Aquí se guardan los
     mensajes de texto a medida que llegan.

* Temporizador de Inactividad: Un temporizador que se inicia cuando el usuario envía su primer mensaje. Si el usuario envía otro mensaje, el temporizador se reinicia.
     Solo cuando el usuario deja de escribir durante un período determinado, el temporizador expira y se activa el procesamiento.

* Feedback Inmediato: Para evitar que el bot parezca "lento" o que no responde, se envía un mensaje automático e instantáneo (¡Hola! Te leo...) justo al recibir el
     primer mensaje de una secuencia. Esto gestiona las expectativas del usuario, haciéndole saber que el bot está atento.

### 1. Diagrama de Flujo (Mermaid)

  El siguiente diagrama visualiza el flujo de decisión que sigue cada mensaje entrante.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant B as Bot (Lógica)
    participant BUF as Buffer/Temporizador
    participant AI as LLM (IA)

    U->>B: Envía mensaje
    B->>B: ¿Es mensaje propio? (No)
    B->>B: ¿En Whitelist / No Blacklist? (Sí)
    B->>B: ¿Humano atendiendo? (No)

    alt Comienza con "/"
        B->>B: Procesar Comando Inmediatamente
        B-->>U: Respuesta de Comando
    else Imagen o Audio (Media)
        B->>B: Procesar Media Inmediatamente
        B-->>U: Respuesta de Media
    else Mensaje de Texto Convencional
        B->>BUF: ¿Existe buffer activo?
        
        alt No existe buffer
            BUF-->>B: No existe
            B-->>U: "¡Hola! Te leo..."
            B->>BUF: Crear buffer + Iniciar Timer
        else Ya existe buffer
            BUF-->>B: Existe
            B->>BUF: Añadir mensaje + Reiniciar Timer
        end

        Note over BUF: Esperando silencio del usuario...

        rect rgb(240, 240, 240)
            BUF->>B: Timer Expira (Usuario dejó de escribir)
            B->>BUF: Obtener y Concatenar mensajes
            B->>AI: Enviar mensajes concatenados
            AI-->>B: Respuesta generada
            B-->>U: Enviar respuesta final
            B->>BUF: Eliminar buffer
        end
    end
```

### 2. Flujo de Ejecución Detallado

  A continuación, se describe un escenario de uso típico:

   1. Usuario envía "Hola":
       * El sistema recibe el mensaje.
       * Verifica que no existe un buffer para este usuario.
       * Acción Inmediata: El bot responde instantáneamente con "¡Hola! Te leo. Tómate tu tiempo para escribir, procesaré tu consulta cuando hagas una pausa.".
       * Acción en Segundo Plano: Se crea un buffer que contiene ["Hola"] y se inicia un temporizador de 8 segundos.

   2. Usuario envía "¿tienen sillas de oficina?" (3 segundos después):
       * El sistema recibe el mensaje.
       * Verifica que sí existe un buffer para este usuario.
       * Acción en Segundo Plano: El nuevo mensaje se añade al buffer, que ahora contiene ["Hola", "¿tienen sillas de oficina?"]. El temporizador de 8 segundos se
         reinicia.

   3. El usuario no escribe más:
       * Pasan 8 segundos sin que llegue un nuevo mensaje.
       * Acción del Temporizador: El temporizador expira.
       * El sistema toma los mensajes del buffer y los une en un solo texto: "Hola\n\n¿tienen sillas de oficina?".
       * Este texto unificado se envía al motor de RAG y al LLM para su procesamiento.
       * El buffer del usuario se elimina, quedando el sistema listo para una nueva secuencia.

   4. El bot responde:
       * El usuario recibe la respuesta generada por el LLM a su consulta completa.

   5. Configuración

  La duración del temporizador de inactividad es configurable para permitir ajustes finos sin necesidad de modificar el código.
