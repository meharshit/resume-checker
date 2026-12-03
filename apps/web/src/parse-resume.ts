import mammoth from "mammoth";
import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const MAX_BYTES = 4 * 1024 * 1024;

export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_BYTES) {
    throw new Error("File is larger than 4 MB. Upload a smaller PDF or DOCX.");
  }

  const name = file.name.toLowerCase();
  const type = file.type;

  if (
    name.endsWith(".docx") ||
    type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const text = result.value?.trim() ?? "";
    if (!text) throw new Error("Could not read text from that Word document.");
    return text;
  }

  if (name.endsWith(".pdf") || type === "application/pdf") {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: buffer }).promise;
    const parts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      parts.push(pageText);
    }
    const text = parts.join("\n").replace(/\s+\n/g, "\n").trim();
    if (!text) {
      throw new Error(
        "No readable text in that PDF. Use a text-based export, not a scanned image.",
      );
    }
    return text;
  }

  throw new Error("Upload a PDF or DOCX file only.");
}
