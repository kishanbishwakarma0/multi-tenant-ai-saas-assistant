import { GoogleGenAI } from "@google/genai";

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }

  return cachedClient;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const ai = getGeminiClient();
  const response = await ai.models.embedContent({
    model: "text-embedding-004",
    contents: texts,
    config: {
      outputDimensionality: 768,
    },
  });

  const embeddings = response.embeddings ?? [];
  if (embeddings.length !== texts.length) {
    throw new Error(
      `Expected ${texts.length} embeddings from Gemini, received ${embeddings.length}`
    );
  }

  return embeddings.map((item, index) => {
    const values = item.values;
    if (!values || values.length !== 768) {
      throw new Error(
        `Invalid embedding dimension for chunk ${index}: expected 768, got ${values?.length ?? 0}`
      );
    }
    return values;
  });
}

export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embedTexts([text]);
  return vector;
}

export function toPgVectorLiteral(values: number[]): string {
  for (const val of values) {
    if (!Number.isFinite(val)) {
      throw new Error("Embedding contains non-finite numeric values");
    }
  }
  return `[${values.join(",")}]`;
}
