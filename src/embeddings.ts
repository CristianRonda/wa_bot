import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

// Inicializamos el modelo de embeddings
export const embeddings = () =>
  new GoogleGenerativeAIEmbeddings({
    model: "gemini-embedding-001", // Google's embedding model
    apiKey: process.env.GOOGLE_API_KEY,
  });
