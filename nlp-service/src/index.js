import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import analyzeRouter from "./routes/analyze.js";
import { getModel } from "./services/semanticChecker.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(analyzeRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, async () => {
  console.log(`NLP service running on port ${PORT}`);
  try {
    await getModel();
    console.log("Semantic model loaded.");
  } catch (err) {
    console.warn("Semantic model preload failed:", err.message);
  }
});
