import { LanceDBRetriever } from "./retriever";
import type { BaseRetriever } from "@langchain/core/retrievers";

/**
 * Tipo de pregunta detectado
 */
export enum QuestionType {
  SIMPLE = "simple", // Pregunta simple, una sola respuesta
  COMPARISON = "comparison", // Comparar productos o opciones
  EXPLORATION = "exploration", // Explorar catálogo o categorías
  SPECIFIC = "specific", // Pregunta específica sobre un producto
}

/**
 * Analiza una pregunta y determina su tipo y complejidad
 */
export function analyzeQuestion(question: string): {
  type: QuestionType;
  optimalK: number;
  reasoning: string;
} {
  const lowerQuestion = question.toLowerCase();

  // Palabras clave para diferentes tipos de preguntas
  const comparisonWords = [
    "comparar",
    "diferencia",
    "mejor",
    "versus",
    "vs",
    "cual",
    "entre",
    "opciones",
  ];
  const explorationWords = [
    "catalogo",
    "catálogo",
    "todos",
    "tipos",
    "que tienen",
    "qué tienen",
    "cuales",
    "cuáles",
    "variedad",
  ];
  const simpleWords = [
    "ubicacion",
    "ubicación",
    "donde",
    "dónde",
    "horario",
    "pago",
    "envio",
    "envío",
    "telefono",
    "teléfono",
  ];

  // Detectar comparaciones
  if (comparisonWords.some((word) => lowerQuestion.includes(word))) {
    return {
      type: QuestionType.COMPARISON,
      optimalK: 6,
      reasoning: "Comparación entre productos/opciones → necesita más contexto",
    };
  }

  // Detectar exploración de catálogo
  if (explorationWords.some((word) => lowerQuestion.includes(word))) {
    return {
      type: QuestionType.EXPLORATION,
      optimalK: 7,
      reasoning: "Exploración de catálogo → mostrar variedad de productos",
    };
  }

  // Detectar preguntas simples (FAQs)
  if (simpleWords.some((word) => lowerQuestion.includes(word))) {
    return {
      type: QuestionType.SIMPLE,
      optimalK: 2,
      reasoning: "Pregunta simple FAQ → poco contexto necesario",
    };
  }

  // Detectar pregunta específica sobre un producto
  // (contiene nombre de mueble específico)
  const furnitureWords = [
    "comedor",
    "cama",
    "closet",
    "escritorio",
    "mesa",
    "silla",
    "sofa",
    "sofá",
    "puerta",
    "mueble de cocina",
    "velador",
  ];
  if (furnitureWords.some((word) => lowerQuestion.includes(word))) {
    return {
      type: QuestionType.SPECIFIC,
      optimalK: 3,
      reasoning: "Pregunta específica sobre un producto → contexto moderado",
    };
  }

  // Default: pregunta moderada
  return {
    type: QuestionType.SPECIFIC,
    optimalK: 4,
    reasoning: "Pregunta general → contexto moderado",
  };
}

/**
 * Crea un retriever adaptivo que ajusta k según la complejidad de la pregunta
 */
export class AdaptiveRetriever {
  /**
   * Obtiene un retriever con el k óptimo para la pregunta
   */
  static getRetriever(question: string, verbose = false): BaseRetriever {
    const analysis = analyzeQuestion(question);

    if (verbose) {
      console.log(`\n📊 Adaptive Retrieval Analysis:`);
      console.log(`   Type: ${analysis.type}`);
      console.log(`   Optimal k: ${analysis.optimalK}`);
      console.log(`   Reasoning: ${analysis.reasoning}\n`);
    }

    return new LanceDBRetriever({ k: analysis.optimalK });
  }

  /**
   * Analiza una pregunta sin crear el retriever
   */
  static analyze(question: string) {
    return analyzeQuestion(question);
  }
}

/**
 * Estadísticas de ahorro por usar retrieval adaptivo
 * Asumiendo:
 * - k fijo = 5 (actual)
 * - Promedio de caracteres por documento = 800
 * - Token = ~4 caracteres
 */
export function calculateSavings(
  questionsProcessed: number,
  distribution: Record<QuestionType, number>,
): {
  tokensUsedFixed: number;
  tokensUsedAdaptive: number;
  tokensSaved: number;
  percentageSaved: number;
} {
  const CHARS_PER_DOC = 800;
  const CHARS_PER_TOKEN = 4;
  const FIXED_K = 5;

  // Tokens con k fijo
  const tokensUsedFixed =
    questionsProcessed * FIXED_K * (CHARS_PER_DOC / CHARS_PER_TOKEN);

  // Tokens con k adaptivo
  let tokensUsedAdaptive = 0;
  for (const [type, count] of Object.entries(distribution)) {
    const analysis = analyzeQuestion(type); // Usar el tipo como pregunta de ejemplo
    tokensUsedAdaptive +=
      count * analysis.optimalK * (CHARS_PER_DOC / CHARS_PER_TOKEN);
  }

  const tokensSaved = tokensUsedFixed - tokensUsedAdaptive;
  const percentageSaved = (tokensSaved / tokensUsedFixed) * 100;

  return {
    tokensUsedFixed,
    tokensUsedAdaptive,
    tokensSaved,
    percentageSaved,
  };
}
