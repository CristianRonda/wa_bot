import { Document } from "@langchain/core/documents";
import { BaseRetriever } from "@langchain/core/retrievers";
import { similaritySearch } from "./database";

export class LanceDBRetriever extends BaseRetriever {
  lc_namespace = ["langchain", "retrievers", "lancedb"];

  constructor(fields?: { k?: number }) {
    super();
    this.k = fields?.k ?? 5;
  }

  k: number;

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    const results = await similaritySearch(query, this.k);

    return results.map(
      (r) =>
        new Document({
          pageContent: r.pageContent,
          metadata: r.metadata,
        }),
    );
  }
}
