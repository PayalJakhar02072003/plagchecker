import sbd from "sbd";

export async function extractText(fileBytes, filename) {
  const filenameLower = filename.toLowerCase();

  if (filenameLower.endsWith(".pdf")) {
    return extractFromPdf(fileBytes, filename);
  }
  if (filenameLower.endsWith(".docx")) {
    return extractFromDocx(fileBytes, filename);
  }

  const error = new Error(
    `Unsupported file type for '${filename}'. Only .pdf and .docx are accepted.`
  );
  error.status = 400;
  throw error;
}

async function extractFromPdf(fileBytes, filename) {
  try {
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(fileBytes);

    if (!data.text || !data.text.trim()) {
      const error = new Error(
        `Could not extract any text from PDF '${filename}'. The file may be scanned or image-based.`
      );
      error.status = 422;
      throw error;
    }

    return normalizeText(data.text);
  } catch (err) {
    if (err.status) throw err;
    const error = new Error(`Failed to parse PDF '${filename}': ${err.message}`);
    error.status = 422;
    throw error;
  }
}

async function extractFromDocx(fileBytes, filename) {
  try {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: fileBytes });

    if (!result.value || !result.value.trim()) {
      const error = new Error(
        `Could not extract any text from DOCX '${filename}'. The file may be empty.`
      );
      error.status = 422;
      throw error;
    }

    return normalizeText(result.value);
  } catch (err) {
    if (err.status) throw err;
    const error = new Error(`Failed to parse DOCX '${filename}': ${err.message}`);
    error.status = 422;
    throw error;
  }
}

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim();
}

export function sentenceTokenize(text) {
  const sentences = sbd.sentences(text, { newline_boundaries: true });
  return sentences.map((s) => s.trim()).filter(Boolean);
}
