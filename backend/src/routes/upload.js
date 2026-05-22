import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import axios from "axios";
import FormData from "form-data";
import { PrismaClient } from "@prisma/client";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();
const prisma = new PrismaClient();

// ─── Multer Configuration ────────────────────────────────────────────────────

const ALLOWED_EXTENSIONS = [".pdf", ".docx"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || "./uploads";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_EXTENSIONS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed. Only ${ALLOWED_EXTENSIONS.join(", ")} files are accepted.`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// ─── Cleanup helper ──────────────────────────────────────────────────────────

function deleteFiles(files) {
  if (!files) return;
  const all = Array.isArray(files) ? files : [files];
  for (const file of all) {
    try {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    } catch (_) {}
  }
}

// ─── POST /api/upload/check ──────────────────────────────────────────────────

router.post(
  "/check",
  authMiddleware,
  upload.fields([
    { name: "source_file", maxCount: 1 },
    { name: "reference_files", maxCount: 20 },
  ]),
  async (req, res, next) => {
    const sourceFiles = req.files?.source_file;
    const referenceFiles = req.files?.reference_files;

    try {
      // Validate files present
      if (!sourceFiles || sourceFiles.length === 0) {
        return res.status(400).json({ error: "source_file is required." });
      }
      if (!referenceFiles || referenceFiles.length === 0) {
        deleteFiles(sourceFiles);
        return res.status(400).json({ error: "At least one reference_file is required." });
      }

      const sourceFile = sourceFiles[0];

      // Save source document record to DB
      const document = await prisma.document.create({
        data: {
          userId: req.user.id,
          filename: sourceFile.originalname,
          filePath: sourceFile.path,
        },
      });

      // Build FormData for NLP service
      const form = new FormData();
      form.append("source_file", fs.createReadStream(sourceFile.path), sourceFile.originalname);
      for (const refFile of referenceFiles) {
        form.append("reference_files", fs.createReadStream(refFile.path), refFile.originalname);
      }

      // Call NLP service with 60s timeout
      let nlpResult;
      try {
        const nlpResponse = await axios.post(
          `${process.env.NLP_SERVICE_URL}/analyze`,
          form,
          {
            headers: form.getHeaders(),
            timeout: 60000,
          }
        );
        nlpResult = nlpResponse.data;
      } catch (nlpErr) {
        deleteFiles(referenceFiles);
        const detail = nlpErr.response?.data?.detail || nlpErr.message;
        return res.status(502).json({ error: `NLP service error: ${detail}` });
      }

      // Save result to DB
      const checkResult = await prisma.checkResult.create({
        data: {
          userId: req.user.id,
          documentId: document.id,
          similarityScore: nlpResult.overall_score,
          combinedScore: nlpResult.overall_score,
          riskLevel: nlpResult.risk_level,
          matchedSections: nlpResult,
        },
      });

      // Clean up reference files after analysis
      deleteFiles(referenceFiles);

      return res.status(200).json({
        id: checkResult.id,
        overall_score: nlpResult.overall_score,
        risk_level: nlpResult.risk_level,
        tfidf_matches: nlpResult.tfidf_matches,
        semantic_matches: nlpResult.semantic_matches,
        combined_matches: nlpResult.combined_matches,
        document: {
          id: document.id,
          filename: document.filename,
        },
      });

    } catch (err) {
      deleteFiles(sourceFiles);
      deleteFiles(referenceFiles);
      next(err);
    }
  }
);

// ─── GET /api/upload/history ─────────────────────────────────────────────────

router.get("/history", authMiddleware, async (req, res, next) => {
  try {
    const results = await prisma.checkResult.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        similarityScore: true,
        riskLevel: true,
        createdAt: true,
        document: {
          select: { filename: true },
        },
      },
    });

    return res.status(200).json({ results });

  } catch (err) {
    next(err);
  }
});

// ─── GET /api/upload/result/:id ──────────────────────────────────────────────

router.get("/result/:id", authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await prisma.checkResult.findUnique({
      where: { id },
      include: {
        document: { select: { filename: true, uploadedAt: true } },
      },
    });

    if (!result) {
      return res.status(404).json({ error: "Result not found." });
    }

    if (result.userId !== req.user.id) {
      return res.status(403).json({ error: "You do not have permission to view this result." });
    }

    return res.status(200).json(result);

  } catch (err) {
    next(err);
  }
});

export default router;
