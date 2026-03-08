import { getDb } from "./db";

export interface CachedResponse {
  id: number;
  question: string;
  question_normalized: string;
  answer: string;
  category: string | null;
  hits: number;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Servicio de caché de respuestas frecuentes
 * Permite reutilizar respuestas a preguntas comunes sin gastar tokens
 */
export class CacheService {
  /**
   * Normaliza una pregunta para matching más flexible
   * - Convierte a minúsculas
   * - Remueve acentos
   * - Remueve signos de puntuación
   * - Remueve espacios extra
   */
  private static normalizeQuestion(question: string): string {
    return question
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remover acentos
      .replace(/[¿?¡!.,;:()"""'']/g, "") // Remover puntuación
      .replace(/\s+/g, " ") // Normalizar espacios
      .trim();
  }

  /**
   * Calcula similaridad simple entre dos textos normalizados
   * Retorna un valor entre 0 y 1
   */
  private static calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.split(" "));
    const words2 = new Set(text2.split(" "));

    // Palabras en común
    const intersection = new Set([...words1].filter((x) => words2.has(x)));

    // Coeficiente de Jaccard
    const union = new Set([...words1, ...words2]);
    return intersection.size / union.size;
  }

  /**
   * Busca una respuesta cacheada para una pregunta
   * @param question - La pregunta del usuario
   * @param minSimilarity - Similaridad mínima para considerar un match (default: 0.85)
   * @returns La respuesta cacheada si existe, null si no
   */
  static findCachedResponse(
    question: string,
    minSimilarity = 0.85,
  ): CachedResponse | null {
    const normalized = this.normalizeQuestion(question);

    // Buscar todas las respuestas cacheadas
    const db = getDb();
    const cached = db
      .prepare(
        `
      SELECT * FROM cached_responses
      ORDER BY hits DESC, created_at DESC
    `,
      )
      .all() as CachedResponse[];

    // Encontrar la mejor coincidencia
    let bestMatch: CachedResponse | null = null;
    let bestSimilarity = 0;

    for (const item of cached) {
      const similarity = this.calculateSimilarity(
        normalized,
        item.question_normalized,
      );

      if (similarity > bestSimilarity && similarity >= minSimilarity) {
        bestSimilarity = similarity;
        bestMatch = item;
      }
    }

    return bestMatch;
  }

  /**
   * Registra el uso de una respuesta cacheada
   * Incrementa el contador de hits y actualiza last_used_at
   */
  static recordCacheHit(cachedId: number): void {
    const db = getDb();
    db.prepare(
      `
      UPDATE cached_responses
      SET hits = hits + 1,
          last_used_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    ).run(cachedId);
  }

  /**
   * Agrega una nueva respuesta al caché
   * Útil para cachear respuestas que se repiten en conversaciones reales
   */
  static addToCache(
    question: string,
    answer: string,
    category: string | null = null,
  ): number {
    const normalized = this.normalizeQuestion(question);
    const db = getDb();

    const result = db
      .prepare(
        `
      INSERT INTO cached_responses (question, question_normalized, answer, category)
      VALUES (?, ?, ?, ?)
    `,
      )
      .run(question, normalized, answer, category);

    return result.lastInsertRowid as number;
  }

  /**
   * Obtiene estadísticas del caché
   */
  static getCacheStats(): {
    total: number;
    totalHits: number;
    topUsed: CachedResponse[];
  } {
    const db = getDb();
    const stats = db
      .prepare(
        `
      SELECT COUNT(*) as total, SUM(hits) as totalHits
      FROM cached_responses
    `,
      )
      .get() as { total: number; totalHits: number };

    const topUsed = db
      .prepare(
        `
      SELECT * FROM cached_responses
      WHERE hits > 0
      ORDER BY hits DESC
      LIMIT 10
    `,
      )
      .all() as CachedResponse[];

    return {
      total: stats.total || 0,
      totalHits: stats.totalHits || 0,
      topUsed,
    };
  }

  /**
   * Limpia respuestas cacheadas que nunca se usaron (hits = 0) y tienen más de 30 días
   */
  static cleanupUnusedCache(daysOld = 30): number {
    const db = getDb();
    const result = db
      .prepare(
        `
      DELETE FROM cached_responses
      WHERE hits = 0
        AND created_at < datetime('now', '-${daysOld} days')
    `,
      )
      .run();

    return result.changes;
  }
}
