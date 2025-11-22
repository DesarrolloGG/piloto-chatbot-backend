// middleware/authApiKey.js
module.exports = function apiKeyAuth(req, res, next) {
  const apiKey = req.header("x-api-key");
  const validKey = process.env.API_KEY;

  if (!validKey) {
    console.error("API_KEY no está definido en .env");
    return res.status(500).json({ error: "API_KEY not configured" });
  }

  if (!apiKey || apiKey !== validKey) {
    return res.status(403).json({ error: "Forbidden: invalid API key" });
  }

  next();
};
