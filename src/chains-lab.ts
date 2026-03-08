import { StringOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { model } from "./config-ai";
import { logWithTime } from "./logger";

/**
 * 1. TRANSFORM CHAIN (Función de Limpieza)
 * En JS/TS, las funciones puras son el mejor reemplazo para TransformChain.
 */
function cleanText(input: { text: string; estilo: string }) {
  let cleaned = input.text;
  // Eliminar URLs
  cleaned = cleaned.replace(/https?:\/\/\S+|www\.\S+/g, "");
  // Eliminar caracteres especiales innecesarios (dejamos letras, números y espacios básicos)
  cleaned = cleaned.replace(/[^\w\sáéíóúÁÉÍÓÚñÑ]/g, "");

  return {
    texto_limpio: cleaned.trim(),
    estilo: input.estilo,
  };
}

/**
 * 2. PROMPTS
 */
const paraphrasePrompt = PromptTemplate.fromTemplate(
  "Parafrasear el siguiente texto limpio usando un estilo {estilo}.\n\nTexto: {texto_limpio}",
);

const summaryPrompt = PromptTemplate.fromTemplate(
  "Genera un resumen muy breve (máximo 15 palabras) del siguiente texto parafraseado:\n\n{paraphrase}",
);

/**
 * 3. COMPOSICIÓN DE CADENAS (LCEL)
 * Usamos el operador pipe (|) o RunnableSequence para encadenar.
 */
const chain = RunnableSequence.from([
  // Paso 1: Limpieza (Función pura)
  cleanText,
  // Paso 2: Paráfrasis (LLM) + Rescate del original
  {
    paraphrase: paraphrasePrompt.pipe(model).pipe(new StringOutputParser()),
    original: (input) => input.texto_limpio,
  },
  // Paso 3: Resumen (Reto / LLM) - Consolidando salida final
  {
    texto_parafraseado: (input) => input.paraphrase,
    resumen: (input) =>
      summaryPrompt.pipe(model).pipe(new StringOutputParser()).invoke({
        paraphrase: input.paraphrase,
      }),
    original: (input) => input.original,
  },
]);

/**
 * EJECUCIÓN DEL LABORATORIO
 */
async function runLab() {
  const input = {
    text: "¡Hola a todos! 🌟 Visiten https://google.com para más info... El clima en Monterrey, México, es increíble hoy!!!",
    estilo: "mexicano muy norteño",
  };

  logWithTime("Iniciando Laboratorio de Cadenas...", "CHAINS");

  const result = await chain.invoke(input);

  console.log("\n==================================================");
  console.log("TEXTO ORIGINAL:", input.text);
  console.log("ESTILO:", input.estilo);
  console.log("--------------------------------------------------");
  console.log("IA (PARÁFRASIS):", result.texto_parafraseado);
  console.log("IA (RESUMEN):", result.resumen);
  console.log("IA (ORIGINAL RESCATADO):", result.original);
  console.log("==================================================\n");

  logWithTime("Laboratorio finalizado.", "CHAINS");
}

runLab();
