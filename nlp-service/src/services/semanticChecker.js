import { pipeline } from "@xenova/transformers";
import { sentenceTokenize } from "./textExtractor.js";

const SEMANTIC_THRESHOLD = 0.4;
const MODEL_NAME = "Xenova/all-MiniLM-L6-v2";

let embedder = null;

export async function getModel() {
  if (!embedder) {
    embedder = await pipeline("feature-extraction", MODEL_NAME, { quantized: true });
  }
  return embedder;
}

function buildChunks(sentences, window = 2) {
  const chunks = [...sentences];
  if (window >= 2) {
    for (let i = 0; i < sentences.length - 1; i++) {
      chunks.push(`${sentences[i]} ${sentences[i + 1]}`);
    }
  }
  return chunks;
}

async function encodeBatch(model, texts) {
  const embeddings = [];

  for (const text of texts) {
    const output = await model(text, { pooling: "mean", normalize: true });
    embeddings.push(Array.from(output.data));
  }

  return embeddings;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

export async function semanticSimilarity(sourceText, referenceTexts) {
  if (!sourceText || !referenceTexts?.length) return [];

  const sourceSentences = sentenceTokenize(sourceText);
  if (!sourceSentences.length) return [];

  const model = await getModel();
  const sourceChunks = buildChunks(sourceSentences, 2);
  const sourceEmbeddings = await encodeBatch(model, sourceChunks);
  const allMatches = {};

  for (let refIndex = 0; refIndex < referenceTexts.length; refIndex++) {
    const refText = referenceTexts[refIndex];
    const refSentences = sentenceTokenize(refText);
    if (!refSentences.length) continue;

    const refChunks = buildChunks(refSentences, 2);
    const refEmbeddings = await encodeBatch(model, refChunks);

    sourceChunks.forEach((sourceChunk, srcIdx) => {
      let bestRefIdx = 0;
      let bestScore = 0;

      refEmbeddings.forEach((refEmbedding, refIdx) => {
        const score = cosineSimilarity(sourceEmbeddings[srcIdx], refEmbedding);
        if (score > bestScore) {
          bestScore = score;
          bestRefIdx = refIdx;
        }
      });

      if (bestScore >= SEMANTIC_THRESHOLD) {
        const key = sourceChunk;
        if (!allMatches[key] || bestScore > allMatches[key].similarity_score) {
          allMatches[key] = {
            reference_index: refIndex,
            source_chunk: sourceChunk,
            matched_text: refChunks[bestRefIdx],
            similarity_score: Math.round(bestScore * 10000) / 10000,
          };
        }
      }
    });
  }

  return Object.values(allMatches).sort((a, b) => b.similarity_score - a.similarity_score);
}
