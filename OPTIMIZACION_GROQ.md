# Análisis y Plan de Optimización para "Wa Muebles Bot" en Groq

## 1. Resumen Ejecutivo

El objetivo de este informe es diseñar una estrategia para que "Wa Muebles Bot" opere de manera eficiente y escalable en la capa gratuita de Groq. El principal desafío identificado es el **alto consumo de tokens por mensaje (promedio de 2,249)**, lo que limita al bot a aproximadamente **6-7 mensajes por minuto** bajo los rate limits de Groq.

Este plan se enfoca en dos áreas críticas:

1. **Optimización de Tokens:** Reducir drásticamente el tamaño de los prompts enviados al LLM, con un enfoque especial en el contexto de RAG y el System Prompt.
2. **Gestión de Entradas:** Implementar un sistema de cola inteligente para agrupar mensajes fragmentados de un mismo usuario, mejorando la calidad del contexto y reduciendo el número de llamadas al LLM.

La implementación exitosa de estas estrategias permitirá un mayor rendimiento, soportando más usuarios simultáneos y mejorando la viabilidad del bot en un entorno de producción.

---

## 2. Estrategias de Optimización de Tokens

Aunque ya se cuenta con un resumen y ventana deslizante para el historial, el promedio de 2,249 tokens sigue siendo elevado. Las áreas de mayor impacto para la optimización son el contexto RAG y el System Prompt.

### 2.1. Optimización del Contexto RAG (Máxima Prioridad)

**Principio:** "Dejar de enviar documentos, empezar a enviar respuestas". El LLM no necesita leer la descripción completa de 5 productos si el usuario solo preguntó por el material de uno.

**Técnicas Accionables:**

1. **Chunking & Embedding Mejorado:**
    * **Acción:** En lugar de hacer "embeddings" de descripciones de productos enteras, divide los textos en fragmentos (chunks) más pequeños y semánticamente coherentes antes de generar los vectores.
    * **Ejemplo:** Un documento de un producto podría dividirse en: `[Chunk de descripción general]`, `[Chunk de dimensiones y peso]`, `[Chunk de materiales y cuidados]`, `[Chunk de garantía y envío]`.
    * **Beneficio:** La búsqueda de similitud será mucho más precisa. Para una pregunta sobre "materiales", el sistema recuperará solo el chunk relevante, no todo el documento, reduciendo los tokens inyectados en un 75% o más para esa consulta.

2. **Contexto Destilado o Resumido (Pre-procesamiento):**
    * **Acción:** Una vez que recuperas los N chunks de texto más relevantes de la base de datos vectorial, no los envíes directamente al LLM principal (ej. Llama 3 70B). En su lugar, haz una llamada previa a un modelo más rápido y barato (ej. Llama 3 8B en Groq) con la instrucción: `"Resume estos textos para responder a la pregunta: '{pregunta_usuario}'"`.
    * **Beneficio:** El modelo principal recibe un párrafo corto y denso en información en lugar de 5 largos fragmentos de texto crudo. Esto reduce drásticamente los tokens de entrada.

3. **Extracción de Atributos Estructurados:**
    * **Acción:** Para consultas sobre datos específicos (precio, color, stock), tu sistema RAG debería ser capaz de extraer directamente el atributo en lugar de un texto.
    * **Ejemplo:** Si el usuario pregunta "¿cuánto cuesta la silla nórdica?", el sistema debería recuperar `{"precio": "$1,499"}` y formular una respuesta simple, potencialmente sin necesidad de llamar al LLM principal.
    * **Beneficio:** Es el método más eficiente en tokens, convirtiendo una llamada al LLM en una simple consulta a la base de datos.

### 2.2. Refinamiento del System Prompt

**Principio:** "Cada token debe justificar su existencia".

* **Acción 1 (Concisión):** Revisa cada frase del prompt. Elimina palabras de relleno, frases introductorias innecesarias ("Tú eres un asistente virtual muy amable que...") y redundancias.
* **Acción 2 (Listas vs. Prosa):** Convierte párrafos de instrucciones en listas con viñetas. Son más fáciles de procesar para el LLM y usan menos tokens.
* **Acción 3 (Few-Shot Prompting):** En lugar de describir un comportamiento complejo con palabras, considera dar 1 o 2 ejemplos de una interacción ideal (pregunta del usuario -> respuesta ideal del bot). A menudo, los LLMs aprenden más de ejemplos que de instrucciones abstractas.

### 2.3. Selección del Modelo Adecuado (Estrategia de "Router")

* **Acción:** Implementar un "router" que clasifique la intención del usuario ANTES de llamar al motor principal.
* **Flujo:**
    1. **Clasificar Intención:** Usar un modelo rápido (Llama 3 8B) para clasificar la pregunta en categorías: `saludo`, `pregunta_producto`, `consulta_envio`, `queja`, `otro`.
    2. **Enrutar:**
        * `saludo` -> Responder con un texto predefinido (costo LLM = 0).
        * `pregunta_producto` -> Activar el flujo RAG completo con el modelo principal (Llama 3 70B).
        * `consulta_envio` -> Llamar a una API de seguimiento (si existe) o dar una respuesta predefinida.
* **Beneficio:** Reserva el uso del modelo más potente y costoso (en tokens y rate limits) solo para las tareas que realmente lo requieren.

---

## 3. Plan de Gestión de Entradas (Sistema de Cola Inteligente)

### 3.1. El Problema: Mensajes Fragmentados ("Efecto Ametralladora")

Los usuarios a menudo envían sus pensamientos en múltiples mensajes cortos y rápidos en lugar de un solo bloque de texto. Procesar cada uno de estos fragmentos individualmente es ineficiente, costoso y puede llevar a respuestas de baja calidad por falta de contexto.

### 3.2. Estrategia Propuesta: "Agrupación por Temporizador de Inactividad"

Esta es una formalización de tu idea, que es excelente y muy utilizada en la industria.

**Flujo de Implementación:**

1. **Buffer por Usuario:** Mantén un buffer (un array de strings o una simple string concatenada) para cada usuario activo.
2. **Inicio/Reinicio de Temporizador:**
    * Al recibir un `Mensaje 1` del `Usuario A`, se añade al buffer de ese usuario y se inicia un temporizador de **10-15 segundos**.
    * Si se recibe un `Mensaje 2` del `Usuario A` antes de que el temporizador termine, se añade al buffer y el temporizador **se reinicia** a su valor original (10-15s).
3. **Ejecución:** Cuando el temporizador de un usuario llega a 0, se considera que ha terminado de escribir. En ese momento:
    * Se concatenan todos los mensajes del buffer en un solo texto coherente.
    * Este texto unificado se envía al motor de procesamiento (Router -> RAG -> LLM).
    * Se limpia el buffer de ese usuario.

**Ventajas:**

* **Ahorro de Costos/Tokens:** Se realiza una sola llamada al LLM para múltiples fragmentos de mensaje, ahorrando la sobrecarga de tokens del System Prompt y el historial en cada llamada.
* **Mejor Contexto:** El LLM recibe la idea completa del usuario de una sola vez, lo que resulta en respuestas más coherentes y precisas.
* **Menos Saturación:** Se reduce la carga sobre la API de Groq, respetando mejor los rate limits.

**Desventajas y Consideraciones:**

* **Latencia Percibida:** El usuario no recibe una respuesta hasta que deja de escribir durante X segundos. Esto puede hacer que el bot se sienta "lento" o que no responde.
* **Ajuste del Temporizador:** Un valor de 15 segundos puede ser demasiado largo. Se recomienda empezar con **5-8 segundos** y ajustarlo según el comportamiento observado de los usuarios.

### 3.3. Estrategia Mejorada: "Agrupación con Feedback Inmediato"

Esta es una mejora sobre la estrategia anterior para mitigar la sensación de lentitud.

**Flujo Híbrido:**

1. Al recibir el `Mensaje 1` del `Usuario A` (y solo si no hay una conversación activa), el bot responde **inmediatamente** con un mensaje corto y predefinido.
    * **Ejemplo de respuesta:** "¡Hola! Te leo. Puedes escribirme todo lo que necesites, procesaré tu consulta en un momento."
2. Al mismo tiempo, se inicia el "Temporizador de Inactividad" (paso 2 de la estrategia anterior) en segundo plano.
3. El resto del flujo continúa como antes: se agrupan los mensajes subsecuentes y se procesan cuando el temporizador expira.

**Beneficio Clave:** Gestiona las expectativas del usuario. El usuario recibe feedback instantáneo, sabe que el bot está "escuchando" y no se impacienta. Esto transforma la percepción de "un bot lento" a "un bot atento que me deja terminar de hablar".

---

## 4. Conclusión y Próximos Pasos

Para hacer que "Wa Muebles Bot" sea un éxito en Groq, se recomienda el siguiente plan de acción:

1. **Implementar Inmediatamente:** El sistema de **"Agrupación con Feedback Inmediato"** con un temporizador inicial de 8 segundos. Es la mejora con mayor impacto en la eficiencia y la experiencia de usuario.
2. **Prioridad Alta:** Realizar una auditoría y optimización del **contexto RAG**. Implementar "Chunking Mejorado" y explorar la "Extracción de Atributos" para las consultas más comunes.
3. **Pruebas y Medición:** Implementar el "Router de Modelos". Realizar pruebas A/B para determinar qué porcentaje de consultas pueden ser resueltas satisfactoriamente por un modelo más pequeño y rápido como Llama 3 8B.
4. **Iterar:** Tras implementar estos cambios, **medir de nuevo el `promedio de tokens/mensaje`**. El objetivo debe ser bajarlo a menos de 800 tokens para obtener un rendimiento robusto en la capa gratuita de Groq, soportando un número significativamente mayor de usuarios simultáneos.
