import { StringOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { summarizationModel } from "./config-ai";

export type IntentionCategory =
  | "saludo"
  | "pregunta_producto"
  | "consulta_envio"
  | "queja"
  | "otro";

export interface IntentionResult {
  category: IntentionCategory;
  confidence: number; // 0-100
  reasoning: string;
}

const intentionPrompt = PromptTemplate.fromTemplate(`
Clasifica la siguiente consulta del usuario en UNA de estas categorías exactas:
- saludo: Saludos iniciales, presentaciones, preguntas de cortesía sin contenido
- pregunta_producto: Preguntas sobre productos, características, precios, materiales, colores
- consulta_envio: Preguntas sobre envío, entrega, horarios, ubicación, formas de pago
- queja: Quejas, reclamos, problemas, insatisfacción con el servicio
- otro: Cualquier otra cosa que no encaje en las categorías anteriores

IMPORTANTE: Responde SOLO en formato JSON válido, sin texto adicional.

Ejemplo de respuesta:
{{"category": "pregunta_producto", "confidence": 95, "reasoning": "El usuario pregunta sobre características de una silla"}}

Consulta del usuario:
"{question}"

Respuesta (solo JSON):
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
): Promise<IntentionResult> {
  try {
    const response = await intentionChain.invoke({
      question: userMessage,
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
  saludo: `👋 ¡Hola! Soy el asistente de *JR Muebles*.

Estoy aquí para ayudarte a encontrar el mueble perfecto. Puedo ayudarte con:
• 💺 Información de productos y precios
• 🎨 Recomendaciones según tus necesidades
• 📍 Ubicación, horarios y formas de pago
• 📦 Información sobre envío

¿Qué tipo de mueble estás buscando?`,

  consulta_envio: `📍 *Información de Entrega*

*Ubicación:*
Sur de Quito, Rumichaca Ñan y Cusubamba
🗺️ Google Maps: https://maps.app.goo.gl/dN7fRuacg6HVAjEj9

*Horarios:*
Lunes a Sábado: 9:00 AM - 6:00 PM
Domingo: 10:00 AM - 4:00 PM

*Formas de Pago:*
💳 Efectivo
💳 Transferencia bancaria
💳 Tarjeta de crédito/débito

¿Necesitas más información sobre algún mueble específico?`,

  queja: `👤 *Transferido a atención personalizada*

Lamento que hayas tenido una mala experiencia. Tu consulta ha sido enviada al Maestro Jorge para que te atienda personalmente.

Te contactaremos pronto para resolver tu inquietud.

¡Gracias por tu paciencia!`,

  pregunta_producto: null, // Requiere RAG
  otro: null, // Requiere RAG o preguntar más
};
