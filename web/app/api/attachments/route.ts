import { extractDocument } from "@/lib/api/ingest/extract";
import { getAuthSession } from "@/lib/server/auth-session";

export const maxDuration = 60;

const allowed = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/markdown",
  "text/plain",
  "text/csv",
];

export async function POST(request: Request) {
  const authSession = await getAuthSession();
  if (!authSession) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size === 0) {
    return Response.json(
      {
        error:
          "That file is empty. If it lives in iCloud Drive or another cloud folder, download it first and try again.",
      },
      { status: 400 }
    );
  }
  if (file.size > 15 * 1024 * 1024) {
    return Response.json({ error: "File is over 15 MB." }, { status: 413 });
  }

  const name = file.name.toLowerCase();
  const supported =
    allowed.includes(file.type) ||
    name.endsWith(".pdf") ||
    name.endsWith(".docx") ||
    name.endsWith(".md") ||
    name.endsWith(".markdown") ||
    name.endsWith(".txt") ||
    name.endsWith(".csv");

  if (!supported) {
    return Response.json(
      { error: "Unsupported file type. Use PDF, DOCX, Markdown, TXT, or CSV." },
      { status: 415 }
    );
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const extracted = await extractDocument(bytes, file.name, file.type);
    if (!extracted.text.trim()) {
      return Response.json(
        {
          error: name.endsWith(".pdf")
            ? "That PDF has no selectable text — it may be a scan. Export a text-based PDF and try again."
            : "No readable text found in that file.",
        },
        { status: 400 }
      );
    }

    return Response.json({
      filename: file.name,
      chars: extracted.text.length,
      preview: extracted.text.slice(0, 700),
      text: extracted.text.slice(0, 12_000),
    });
  } catch (error) {
    console.error("attachment extraction failed", {
      filename: file.name,
      mime: file.type,
      bytes: file.size,
      error,
    });
    return Response.json(
      {
        error:
          error instanceof Error
            ? `Could not read that file: ${error.message}`
            : "Could not read that file.",
      },
      { status: 500 }
    );
  }
}
