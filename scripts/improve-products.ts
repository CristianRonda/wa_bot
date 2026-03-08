import { writeFileSync } from "node:fs";
import { type Product, products } from "./products.type";

interface VectorReadyProduct {
  id: string;
  embeddingText: string;
  metadata: {
    n: string;
    cat: string;
    prc: string;
    mat: string;
  };
}

const prepareForVectoDB = (products: Product[]): VectorReadyProduct[] => {
  return products.map((p) => {
    const embeddingText = `
      Producto: ${p.name}. 
      Categoría: ${p.category}. 
      Material: ${p.material}. 
      Descripción: ${p.description}. 
      Características: ${p.features.join(", ")}.
      ${p.dimensions ? `Dimensiones: ${p.dimensions}` : ""}
    `
      .replace(/\s+/g, " ")
      .trim();

    return {
      id: p.id,
      embeddingText,
      metadata: {
        n: p.name,
        cat: p.category,
        prc: p.priceRange,
        mat: p.material,
      },
    };
  });
};

const readyToInsert = prepareForVectoDB(products);

writeFileSync("./assets/text/data.txt", JSON.stringify(readyToInsert, null, 2));
