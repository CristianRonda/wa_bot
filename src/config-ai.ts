import { PromptTemplate } from "@langchain/core/prompts";
import { ChatGroq } from "@langchain/groq";
import { WHATSAPP_PROMPT_TEMPLATE } from "./config/system-prompt";

// 1. Definimos el modelo de lenguaje (LLM)
// Configurado con max_tokens para respuestas cortas y concisas
export const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  temperature: 0,
  maxTokens: 180, // Límite para mantener respuestas cortas (3-4 líneas + links)
});

// 2. El "Template" que le da el contexto a la IA
// Prompt optimizado para WhatsApp con personalidad de JR Muebles
export const prompt = PromptTemplate.fromTemplate(WHATSAPP_PROMPT_TEMPLATE);
