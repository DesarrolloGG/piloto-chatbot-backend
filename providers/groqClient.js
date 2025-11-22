const Groq = require("groq-sdk");

function getGroqClient() {
  return new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });
}

module.exports = { getGroqClient };
