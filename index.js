require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require("body-parser");
const { askAI } = require('./services/aiServices.js');
const { indexPdfFile } = require('./services/indexerService'); // ver abajo
const app = express();
const apiKeyAuth = require('./middleware/authApiKey');


app.use(cors());
app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    mode: process.env.USE_GROQ === "true" ? "GROQ (DEV)" : "OPENAI (PROD)"
  });
});

app.post("/chat", apiKeyAuth, async (req, res) => {
  try {
    const { message } = req.body;
    const provider = req.headers["x-ai-provider"] || "groq";

    const reply = await askAI(message, provider);

    res.json({ reply });
  } catch (err) {
    console.error("Error en /chat:", err);
    res.status(500).json({ error: "Error al procesar la IA" });
  }
});

/**
 * Endpoint de indexación (piloto):
 * Cuerpo: { url: "/mnt/data/Manual de usuario - Gastos (1).pdf" }
 * En dev puedes pasar la ruta local tal como la subiste.
 */
app.post('/index', apiKeyAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'url required' });

    // Seguridad: permitir sólo rutas dentro de /mnt/data en piloto
    if (!url.startsWith('/mnt/data/')) {
      return res.status(403).json({ error: 'Only /mnt/data/ paths allowed in pilot' });
    }

    const result = await indexPdfFile(url); // implementa indexador que usa openai embeddings o groq embeddings según env
    res.json({ ok: true, details: result });
  } catch (err) {
    console.error('Error /index', err);
    res.status(500).json({ error: 'Indexing failed', details: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend en puerto ${PORT}`));
