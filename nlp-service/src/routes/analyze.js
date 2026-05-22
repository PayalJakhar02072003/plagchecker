import { Router } from "express";
import multer from "multer";
import { extractText } from "../services/textExtractor.js";
import { tfidfSimilarity } from "../services/tfidfChecker.js";
import { semanticSimilarity } from "../services/semanticChecker.js";
import { generatePdfReport } from "../services/reportGenerator.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

const TFIDF_WEIGHT = 0.6;
const SEMANTIC_WEIGHT = 0.4;

function computeRiskLevel(score) {
  if (score < 0.2) return "low";
  if (score <= 0.5) return "medium";
  return "high";
}

function computeOverallScore(matches) {
  if (!matches.length) return 0;

  const top = matches.slice(0, 10);
  const weights = top.map((_, i) => 1 / (i + 1));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const weightedSum = top.reduce(
    (sum, match, i) => sum + match.similarity_score * weights[i],
    0
  );

  return Math.round((weightedSum / totalWeight) * 10000) / 10000;
}

function mergeMatches(tfidfMatches, semanticMatches) {
  const combined = {};

  tfidfMatches.forEach((match) => {
    const key = match.source_chunk;
    combined[key] = {
      ...match,
      tfidf_score: match.similarity_score,
      semantic_score: 0,
      similarity_score: Math.round(match.similarity_score * TFIDF_WEIGHT * 10000) / 10000,
    };
  });

  semanticMatches.forEach((match) => {
    const key = match.source_chunk;
    if (combined[key]) {
      combined[key].semantic_score = match.similarity_score;
      combined[key].similarity_score =
        Math.round(
          (combined[key].tfidf_score * TFIDF_WEIGHT + match.similarity_score * SEMANTIC_WEIGHT) *
            10000
        ) / 10000;
    } else {
      combined[key] = {
        ...match,
        tfidf_score: 0,
        semantic_score: match.similarity_score,
        similarity_score:
          Math.round(match.similarity_score * SEMANTIC_WEIGHT * 10000) / 10000,
      };
    }
  });

  return Object.values(combined).sort((a, b) => b.similarity_score - a.similarity_score);
}

router.post(
  "/analyze",
  upload.fields([
    { name: "source_file", maxCount: 1 },
    { name: "reference_files", maxCount: 20 },
  ]),
  async (req, res) => {
    try {
      const sourceFiles = req.files?.source_file;
      const referenceFiles = req.files?.reference_files;

      if (!sourceFiles?.length) {
        return res.status(400).json({ detail: "source_file is required." });
      }
      if (!referenceFiles?.length) {
        return res.status(400).json({ detail: "At least one reference_file is required." });
      }

      const sourceFile = sourceFiles[0];

      let sourceText;
      try {
        sourceText = await extractText(sourceFile.buffer, sourceFile.originalname);
      } catch (err) {
        return res.status(err.status || 422).json({ detail: err.message });
      }

      const referenceTexts = [];
      for (const refFile of referenceFiles) {
        try {
          referenceTexts.push(await extractText(refFile.buffer, refFile.originalname));
        } catch (err) {
          return res.status(err.status || 422).json({ detail: err.message });
        }
      }

      const [tfidfMatches, semanticMatches] = await Promise.all([
        Promise.resolve(tfidfSimilarity(sourceText, referenceTexts)),
        semanticSimilarity(sourceText, referenceTexts),
      ]);

      const combinedMatches = mergeMatches(tfidfMatches, semanticMatches);
      const overallScore = computeOverallScore(combinedMatches);
      const riskLevel = computeRiskLevel(overallScore);

      return res.json({
        overall_score: overallScore,
        risk_level: riskLevel,
        tfidf_matches: tfidfMatches,
        semantic_matches: semanticMatches,
        combined_matches: combinedMatches,
      });
    } catch (err) {
      return res.status(500).json({ detail: `Similarity analysis failed: ${err.message}` });
    }
  }
);

router.post("/generate-report", async (req, res) => {
  try {
    const pdfBytes = await generatePdfReport(req.body);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="report.pdf"');
    return res.send(pdfBytes);
  } catch (err) {
    return res.status(500).json({ detail: `PDF generation failed: ${err.message}` });
  }
});

export default router;
