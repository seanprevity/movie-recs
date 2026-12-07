import {
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";

/*
 * Turns a description ("lonely robot in space") into the same kind of 384 numbers the films
 * were given by the Python pipeline (ingest/db_ingest/embeddings.py), so the two can be compared.
 *
 * Same model as the ingest: BAAI/bge-small-en-v1.5, here as its ONNX port, quantized (q8) to
 * about 35 MB. A film's text embedded here and in Python agrees to a cosine of 0.998.
 */
const MODEL = "Xenova/bge-small-en-v1.5";

// BGE's instruction for search queries. Only queries get it; the films were embedded without it.
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

// Loaded on first use, then kept. The first load downloads the model into the local cache.
let extractor: Promise<FeatureExtractionPipeline> | null = null;

function getExtractor(): Promise<FeatureExtractionPipeline> {
  extractor ??= pipeline("feature-extraction", MODEL, { dtype: "q8" });
  return extractor;
}

/**
 * 384 numbers for a piece of text. CLS pooling and normalizing match what sentence-transformers
 * does for this model in Python.
 */
export async function embedText(text: string): Promise<number[]> {
  const extract = await getExtractor();
  const output = await extract(text, { pooling: "cls", normalize: true });
  return Array.from(output.data as Float32Array);
}

/** Embedding for something a visitor typed, with BGE's search instruction in front. */
export function embedQuery(query: string): Promise<number[]> {
  return embedText(QUERY_PREFIX + query);
}
