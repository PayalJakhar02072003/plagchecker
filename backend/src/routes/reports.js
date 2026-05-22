import { Router } from "express";
import axios from "axios";
import { PrismaClient } from "@prisma/client";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();
const prisma = new PrismaClient();

// ─── GET /api/reports/:id/download ───────────────────────────────────────────

router.get("/:id/download", authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Fetch result from DB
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
      return res.status(403).json({ error: "You do not have permission to download this report." });
    }

    // Build payload for NLP service
    const reportPayload = {
      ...(result.matchedSections || {}),
      filename: result.document.filename,
      overall_score: result.similarityScore,
      risk_level: result.riskLevel,
      created_at: result.document.uploadedAt?.toISOString() || new Date().toISOString(),
    };

    // Call NLP service to generate PDF
    let pdfBuffer;
    try {
      const nlpResponse = await axios.post(
        `${process.env.NLP_SERVICE_URL}/generate-report`,
        reportPayload,
        {
          headers: { "Content-Type": "application/json" },
          responseType: "arraybuffer",
          timeout: 30000,
        }
      );
      pdfBuffer = nlpResponse.data;
    } catch (nlpErr) {
      const detail = nlpErr.response?.data
        ? Buffer.from(nlpErr.response.data).toString()
        : nlpErr.message;
      return res.status(502).json({ error: `PDF generation failed: ${detail}` });
    }

    // Stream PDF back to client
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="report-${id}.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    return res.send(Buffer.from(pdfBuffer));

  } catch (err) {
    next(err);
  }
});

export default router;
