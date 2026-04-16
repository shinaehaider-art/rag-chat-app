import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { embedText } from "@/lib/embeddings";
import { getPineconeIndex } from "@/lib/pinecone";

export const runtime = "nodejs";
export const maxDuration = 60;

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "messages array is required" },
        { status: 400 }
      );
    }

    const userQuery = messages[messages.length - 1]?.content as string;
    if (!userQuery) {
      return NextResponse.json(
        { error: "Last message must have content" },
        { status: 400 }
      );
    }

    // Embed the query and search Pinecone
    const queryEmbedding = await embedText(userQuery);
    const index = getPineconeIndex();

    const searchResults = await index.query({
      vector: queryEmbedding,
      topK: 5,
      includeMetadata: true,
    } as any);

    // Build context from retrieved chunks
    const context = searchResults.matches
      .filter((m) => (m.score ?? 0) > 0.3)
      .map((m, i) => {
        const source = m.metadata?.source ?? "unknown";
        const text = m.metadata?.text ?? "";
        return `[${i + 1}] (from ${source})\n${text}`;
      })
      .join("\n\n");

    const systemPrompt =
      context.length > 0
        ? `You are a helpful assistant that answers questions based on the provided document context.

Use the context below to answer the user's question. If the context doesn't contain enough information, say so clearly rather than making things up.

Context:
${context}`
        : `You are a helpful assistant. No relevant documents were found for this query. Let the user know they should upload relevant documents first, then answer as best you can from general knowledge.`;

    // Stream response from Claude
    const stream = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      stream: true,
    });

    // Return a streaming response
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      },
    });

    return new NextResponse(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Sources": JSON.stringify(
          searchResults.matches
            .filter((m) => (m.score ?? 0) > 0.3)
            .map((m) => m.metadata?.source)
            .filter((v, i, a) => a.indexOf(v) === i)
        ),
      },
    });
  } catch (err) {
    console.error("Chat error:", err);
    return NextResponse.json(
      { error: "Failed to generate response" },
      { status: 500 }
    );
  }
}
