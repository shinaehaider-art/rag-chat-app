# RAG Chat — Chat With Your Documents

**Live Demo:** [rag-chat-app-theta.vercel.app](https://rag-chat-app-theta.vercel.app)

A full-stack AI application that lets you upload PDF or text documents and ask questions about them. Built with Next.js, Claude, and Pinecone.

---

## What It Does

Upload any PDF or text file, then ask questions about it in natural language. The app retrieves the most relevant sections of your document and uses Claude to generate accurate, grounded answers — with source citations.

---

## How It Works

1. User uploads a PDF or TXT file
2. The app splits the document into chunks and generates vector embeddings using OpenAI
3. Embeddings are stored in Pinecone (vector database)
4. User asks a question
5. The question is embedded and used to search Pinecone for the most relevant chunks
6. Claude uses those chunks to generate a precise, cited answer

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 + Tailwind CSS |
| Backend | Next.js API Routes (Node.js) |
| AI / LLM | Claude API (Anthropic) |
| Embeddings | OpenAI text-embedding-3-small |
| Vector Database | Pinecone |
| PDF Parsing | pdf2json |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites

- Node.js 18+
- Anthropic API key ([console.anthropic.com](https://console.anthropic.com))
- OpenAI API key ([platform.openai.com](https://platform.openai.com))
- Pinecone API key ([pinecone.io](https://pinecone.io))

### Installation

```bash
git clone https://github.com/shinaehaider-art/rag-chat-app.git
cd rag-chat-app
npm install
```

### Environment Variables

Create a `.env.local` file in the root directory:

```
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENAI_API_KEY=your_openai_key_here
PINECONE_API_KEY=your_pinecone_key_here
PINECONE_INDEX_NAME=rag-chat-index
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Usage

1. Click **Upload PDF or TXT** to upload a document
2. Wait for the document to be indexed (you'll see the chunk count appear)
3. Type a question in the chat box and press Send
4. Claude will answer based on your document content and cite the source

---

## Project Structure

```
rag-chat-app/
├── app/
│   ├── api/
│   │   ├── chat/route.ts       # Chat API — queries Pinecone + calls Claude
│   │   └── upload/route.ts     # Upload API — parses PDF, creates embeddings
│   └── page.tsx                # Main UI
├── lib/
│   ├── embeddings.ts           # OpenAI embedding functions + text chunking
│   └── pinecone.ts             # Pinecone client setup
└── .env.local                  # API keys (not committed)
```

---

## Key Concepts

**RAG (Retrieval-Augmented Generation)** grounds the AI's responses in your actual documents rather than its training data, reducing hallucinations and improving accuracy.

**Vector embeddings** convert text into high-dimensional numbers that capture semantic meaning, enabling similarity search beyond simple keyword matching.

**Chunking** splits documents into overlapping segments so relevant context is retrievable even when an answer spans multiple sections.

---

## Author

Built by Shinae Haider as a portfolio project demonstrating full-stack AI engineering.
