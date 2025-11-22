// services/indexerService.js
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const OpenAI = require('openai');
const { getGroqClient } = require('../providers/groqClient');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function pdfToChunks(pdfPath, { chunkSize = 400, overlap = 80 } = {}) {
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdfParse(dataBuffer);
  const raw = data.text || '';
  const pages = raw.split(/\f|\n{2,}/).map(p=>p.trim()).filter(Boolean);

  const chunks = [];
  let id = 0;
  for (let i = 0; i < pages.length; i++) {
    const text = pages[i].replace(/\s+/g,' ').trim();
    if (!text) continue;
    let start = 0;
    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      const snippet = text.slice(start, end).trim();
      if (snippet.length > 20) {
        chunks.push({ id: `p${i+1}-c${++id}`, page: i+1, text: snippet });
      }
      if (end === text.length) break;
      start = Math.max(0, end - overlap);
    }
  }
  return chunks;
}

async function embedBatchOpenAI(texts) {
  const resp = await openai.embeddings.create({ model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small', input: texts });
  return resp.data.map(d => d.embedding);
}

async function embedBatchGroq(texts) {
  const groq = getGroqClient();
  // groq embeddings API call (pseudocode — ajusta según SDK real)
  const resp = await groq.embeddings.create({ model: 'embed-english-001', input: texts });
  return resp.data.map(d => d.embedding);
}

async function indexPdfFile(pdfPath) {
  // 1) chunk
  const chunks = await pdfToChunks(pdfPath);
  // 2) embeddings (según ENV)
  const useGroq = process.env.USE_GROQ === 'true';
  const vectors = [];
  for (let i = 0; i < chunks.length; i += 10) {
    const batch = chunks.slice(i, i + 10);
    const texts = batch.map(b => b.text);
    const embs = useGroq ? await embedBatchGroq(texts) : await embedBatchOpenAI(texts);
    for (let j = 0; j < embs.length; j++) {
      vectors.push({
        id: batch[j].id,
        values: embs[j],
        metadata: { page: batch[j].page, text: batch[j].text.slice(0,500) }
      });
    }
  }

  // 3) Save locally as fallback (piloto)
  const outDir = path.join(__dirname, '..', 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'vectors.json');
  fs.writeFileSync(outPath, JSON.stringify(vectors, null, 2));
  return { chunks: chunks.length, vectorsSaved: vectors.length, outPath };
}

module.exports = { indexPdfFile };
