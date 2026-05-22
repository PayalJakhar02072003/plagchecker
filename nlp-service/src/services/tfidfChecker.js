import stringSimilarity from "string-similarity";
import { sentenceTokenize } from "./textExtractor.js";

const TFIDF_THRESHOLD = 0.25;
const EXACT_MATCH_THRESHOLD = 0.85;

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function getNgrams(tokens) {
  const ngrams = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    ngrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return ngrams;
}

function buildTfidfVectors(sentences) {
  const docs = sentences.map((s) => getNgrams(tokenize(s)));
  const df = {};

  docs.forEach((tokens) => {
    new Set(tokens).forEach((term) => {
      df[term] = (df[term] || 0) + 1;
    });
  });

  const n = docs.length;

  return docs.map((tokens) => {
    const tf = {};
    tokens.forEach((term) => {
      tf[term] = (tf[term] || 0) + 1;
    });

    const vector = {};
    Object.keys(tf).forEach((term) => {
      vector[term] = (tf[term] / tokens.length) * Math.log(n / (df[term] || 1));
    });

    return vector;
  });
}

function cosineSimilarity(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  keys.forEach((key) => {
    const va = a[key] || 0;
    const vb = b[key] || 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  });

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function exactMatchScore(a, b) {
  return stringSimilarity.compareTwoStrings(a.toLowerCase(), b.toLowerCase());
}

export function tfidfSimilarity(sourceText, referenceTexts) {
  if (!sourceText || !referenceTexts?.length) return [];

  const sourceSentences = sentenceTokenize(sourceText);
  if (!sourceSentences.length) return [];

  const allMatches = {};

  referenceTexts.forEach((refText, refIndex) => {
    const refSentences = sentenceTokenize(refText);
    if (!refSentences.length) return;

    const corpus = [...sourceSentences, ...refSentences];
    const vectors = buildTfidfVectors(corpus);
    const sourceVectors = vectors.slice(0, sourceSentences.length);
    const refVectors = vectors.slice(sourceSentences.length);

    sourceSentences.forEach((sourceSentence, srcIdx) => {
      let bestRefIdx = 0;
      let bestScore = 0;

      refVectors.forEach((refVector, refIdx) => {
        const score = cosineSimilarity(sourceVectors[srcIdx], refVector);
        if (score > bestScore) {
          bestScore = score;
          bestRefIdx = refIdx;
        }
      });

      if (bestScore >= TFIDF_THRESHOLD) {
        const key = sourceSentence;
        if (!allMatches[key] || bestScore > allMatches[key].similarity_score) {
          allMatches[key] = {
            reference_index: refIndex,
            source_chunk: sourceSentence,
            matched_text: refSentences[bestRefIdx],
            similarity_score: roundScore(bestScore),
          };
        }
      }
    });

    sourceSentences.forEach((srcSentence) => {
      let bestScore = 0;
      let bestRefSentence = "";

      refSentences.forEach((refSentence) => {
        const ratio = exactMatchScore(srcSentence, refSentence);
        if (ratio > bestScore) {
          bestScore = ratio;
          bestRefSentence = refSentence;
        }
      });

      if (bestScore >= EXACT_MATCH_THRESHOLD) {
        const key = srcSentence;
        if (!allMatches[key] || bestScore > allMatches[key].similarity_score) {
          allMatches[key] = {
            reference_index: refIndex,
            source_chunk: srcSentence,
            matched_text: bestRefSentence,
            similarity_score: roundScore(bestScore),
          };
        }
      }
    });
  });

  return Object.values(allMatches).sort((a, b) => b.similarity_score - a.similarity_score);
}

function roundScore(score) {
  return Math.round(score * 10000) / 10000;
}
