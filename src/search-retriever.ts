import { TavilySearchAPIRetriever } from "@langchain/community/retrievers/tavily_search_api";
import { Document } from "@langchain/core/documents";
import { BaseRetriever } from "@langchain/core/retrievers";

/**
 * Este Retriever busca en internet usando Tavily.
 *
 * NOTA: Requiere la variable de entorno TAVILY_API_KEY.
 * Si no hay llave, devolverá una búsqueda vacía como ejemplo.
 */
export class WebSearchRetriever extends BaseRetriever {
  lc_namespace = ["langchain", "retrievers", "web"];

  private internalRetriever: TavilySearchAPIRetriever | null = null;

  constructor(fields?: { k?: number }) {
    super();

    if (process.env.TAVILY_API_KEY) {
      this.internalRetriever = new TavilySearchAPIRetriever({
        k: fields?.k ?? 5,
      });
    }
  }

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    if (!this.internalRetriever) {
      console.warn(
        "⚠️ TAVILY_API_KEY no encontrada. Usando modo simulación (Mock).",
      );
      return [
        new Document({
          pageContent: `Simulación de búsqueda web para: "${query}". (Para resultados reales, agrega TAVILY_API_KEY a tu .env)`,
          metadata: { source: "https://tavily.com", page: 1 },
        }),
      ];
    }

    return await this.internalRetriever.invoke(query);
  }
}
