import { StringOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { summarizationModel } from "./config-ai";

export type IntentionCategory =
  | "saludo"
  | "pregunta_producto"
  | "consulta_envio"
  | "consulta_pago"
  | "duda_seguridad"
  | "queja"
  | "otro";

export interface IntentionResult {
  category: IntentionCategory;
  confidence: number; // 0-100
  reasoning: string;
}

const intentionPrompt = PromptTemplate.fromTemplate(`
Clasifica la siguiente consulta del usuario en UNA de estas categorías exactas:

DEFINICIONES:
- **saludo**: Solo saludos, presentaciones, cortesía. Sin productos/envío/problemas.
  Ej: "Hola", "Buenos días"

- **pregunta_producto**: Preguntas sobre existencia, características, tipos, precios de productos.
  Ej: "Tienen camas?", "Precio de camas", "Materiales?"

- **consulta_envio**: Solo envío, entrega, horarios, ubicación, sin productos específicos.
  Ej: "¿Dónde están?", "¿Abierto domingos?", "¿Hacen envíos?"

- **consulta_pago**: Preguntas sobre formas de pago, cargos, métodos, recargos, Payphone.
  Ej: "¿Cómo se paga?", "¿Cuál es el cargo?", "¿Aceptan tarjeta?", "¿Efectivo?"

- **duda_seguridad**: Preguntas sobre confianza, seguridad, RUC, verificación, legitimidad, reseñas.
  Ej: "¿Es seguro?", "¿RUC?", "¿Estafa?", "¿Verificar?", "¿Reseñas?"

- **queja**: Insatisfacción, reclamos, problemas sobre servicio o producto.
  Ej: "Llegó roto", "Mala calidad"

- **otro**: Lo que no cabe.

REGLA: Si menciona un producto (cama, silla, etc) → pregunta_producto (prioritario).

Ejemplos:
1. "¿Cuánto cuesta la cama?" → {{"category": "pregunta_producto"}}
2. "¿Cómo se paga?" → {{"category": "consulta_pago"}}
3. "¿Es seguro el negocio?" → {{"category": "duda_seguridad"}}
4. "¿Dónde están?" → {{"category": "consulta_envio"}}

Consulta: "{question}"
Respuesta (JSON):
`);

const intentionChain = RunnableSequence.from([
  {
    question: (input: { question: string }) => input.question,
  },
  intentionPrompt,
  summarizationModel,
  new StringOutputParser(),
]);

/**
 * Clasifica la intención del usuario usando el modelo pequeño (llama-3.1-8b-instant)
 * Devuelve la categoría, confianza y razonamiento
 */
export async function classifyIntention(
  userMessage: string,
  conversationHistory?: string,
): Promise<IntentionResult> {
  try {
    // Si el mensaje es muy corto y tiene palabras clave de materiales/respuestas,
    // es claramente una continuación de pregunta_producto
    const materialKeywords = [
      "seike",
      "laurel",
      "mdf",
      "blanco",
      "negro",
      "cafe",
      "roble",
    ];
    const responseKeywords = [
      "sí",
      "si",
      "no",
      "nope",
      "ok",
      "okey",
      "vale",
      "aja",
      "ajá",
      "claro",
      "perfecto",
    ];
    const allKeywords = [...materialKeywords, ...responseKeywords];

    if (userMessage.length < 50) {
      const hasKeyword = allKeywords.some((kw) =>
        userMessage.toLowerCase().includes(kw),
      );
      if (hasKeyword) {
        return {
          category: "pregunta_producto",
          confidence: 95,
          reasoning:
            "Respuesta corta con palabra clave de producto/confirmación",
        };
      }
    }

    // Para mensajes normales, usar el modelo con contexto si está disponible
    const contextNote = conversationHistory
      ? `\n\nCONTEXTO DE CONVERSACIÓN ANTERIOR:\n${conversationHistory}\n\nAnaliza considerando el contexto previo.`
      : "";

    const response = await intentionChain.invoke({
      question: userMessage + contextNote,
    });

    // Parse JSON response
    const cleanedResponse = response.trim();
    const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      console.warn(
        "⚠️ No se pudo extraer JSON de la clasificación, asumiendo 'otro'",
      );
      return {
        category: "otro",
        confidence: 0,
        reasoning: "No se pudo clasificar la intención",
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Validar que la categoría sea válida
    const validCategories: IntentionCategory[] = [
      "saludo",
      "pregunta_producto",
      "consulta_envio",
      "queja",
      "otro",
    ];

    const category = validCategories.includes(parsed.category)
      ? (parsed.category as IntentionCategory)
      : "otro";

    return {
      category,
      confidence: Math.min(100, Math.max(0, parsed.confidence || 50)),
      reasoning: parsed.reasoning || "Sin explicación",
    };
  } catch (error) {
    console.error("❌ Error clasificando intención:", error);
    return {
      category: "otro",
      confidence: 0,
      reasoning: "Error en la clasificación",
    };
  }
}

// Respuestas predefinidas para categorías que no requieren RAG
export const PREDEFINED_RESPONSES: Record<IntentionCategory, string | null> = {
  saludo: `Buen día. Soy el asistente de JR Muebles.

Estoy aquí para ayudarle a encontrar el mueble que necesita. Puedo asesorarle sobre:
• Información de productos y precios
• Recomendaciones según sus necesidades
• Ubicación, horarios y formas de pago
• Información sobre envío

¿Qué tipo de mueble está buscando?`,

  consulta_envio: `📍 *Información de Ubicación y Horarios*

*Ubicación:*
Sur de Quito, Rumichaca Ñan y Cusubamba
Google Maps: https://maps.app.goo.gl/dN7fRuacg6HVAjEj9

*Horarios:*
Lunes a Sábado: 9:00 AM - 6:00 PM
Domingo: 10:00 AM - 4:00 PM

*Envíos:*
Envío gratis en el sur de Quito. Otras zonas varía según distancia. Provincias por Tramaco con seguimiento: https://www.tramaco.com.ec/rastreo.html

¿Puedo ayudarle con algún mueble en particular?`,

  consulta_pago: `💳 *Formas de Pago*

Aceptamos:
• Efectivo
• Transferencia bancaria
• Tarjeta de crédito/débito (Payphone)

*Términos:*
50% anticipo, 50% contra entrega

*Tarjetas de Crédito:*
Aplicamos 8% de recargo por comisión. Más info: https://payphone.app/para-personas

¿Necesita información sobre algún producto específico?`,

  duda_seguridad: `✓ *Seguridad y Confianza*

Somos un negocio formal registrado en el SRI:
RUC: 0501897557001
Verificar: https://srienlinea.sri.gob.ec/sri-en-linea/SriRucWeb/ConsultaRuc/Consultas/consultaRuc

*Puede verificarnos en:*
📍 Local físico: Sur de Quito, Rumichaca Ñan y Cusubamba
⭐ Google Maps: Vea nuestras reseñas
📱 TikTok: https://www.tiktok.com/@jrmueblesecuador1
📸 Instagram: https://www.instagram.com/jr.muebles.ec/
📘 Facebook: https://www.facebook.com/profile.php?id=100063683825648

Para envíos provinciales usamos Tramaco con rastreo: https://www.tramaco.com.ec/rastreo.html

¿Tiene alguna otra pregunta?`,

  queja: `Lamento la situación. Su consulta ha sido enviada al Maestro Jorge para que le atienda personalmente.

Nos pondremos en contacto pronto para resolver su inquietud.

Agradezco su paciencia.`,

  pregunta_producto: null, // Requiere RAG
  otro: null, // Requiere RAG o preguntar más
};
