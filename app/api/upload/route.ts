import { NextRequest, NextResponse } from "next/server";
import PDFParser from "pdf2json";
import { chunkText, embedBatch } from "@/lib/embeddings";
import { getPineconeIndex } from "@/lib/pinecone";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const allowedTypes = ["application/pdf", "text/plain"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF and plain text files are supported" },
        { status: 400 }
      );
    }

    // Extract text
    const buffer = Buffer.from(await file.arrayBuffer());
    let text: string;

    if (file.type === "application/pdf") {
      const pdfParser = new PDFParser();
      text = await new Promise((resolve, reject) => {
        pdfParser.on("pdfParser_dataReady", (data: any) => {
          resolve(data.Pages.map((p: any) => p.Texts.map((t: any) => t.R.map((r: any) => { try { return decodeURIComponent(r.T); } catch { return r.T; } }).join("")).join(" ")).join("\n"));
        });
        pdfParser.on("pdfParser_dataError", reject);
        pdfParser.parseBuffer(buffer);
      });
    } else {
      text = buffer.toString("utf-8");
    }

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Could not extract text from file" },
        { status: 422 }
      );
    }

    // Chunk the text
    const chunks = chunkText(text, 50, 5);
    console.log("Text length:", text?.length, "Chunks:", chunks.length);
    const docId = `${Date.now()}-${file.name.replace(/[^a-z0-9]/gi, "_")}`;

    // Embed in batches of 50
    const BATCH_SIZE = 50;
    const index = getPineconeIndex();
    let totalUpserted = 0;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);
      const embeddings = await embedBatch(batch);

      const vectors = batch.map((chunk, j) => ({
        id: `${docId}-chunk-${i + j}`,
        values: embeddings[j],
        metadata: {
          text: chunk,
          source: file.name,
          docId,
          chunkIndex: i + j,
        },
      }));

      console.log("Vectors to upsert:", vectors.length, JSON.stringify(vectors[0]).slice(0, 100));
await index.upsert(vectors as any);
      totalUpserted += vectors.length;
    }

    return NextResponse.json({
      success: true,
      docId,
      fileName: file.name,
      chunks: totalUpserted,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Failed to process file" },
      { status: 500 }
    );
  }
}
