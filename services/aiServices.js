const { getGroqClient } = require("../providers/groqClient");
const { getOpenAIClient } = require("../providers/openaiClient");

const GABO_PROMPT = `
Eres GABO, el asistente oficial de Grupo Gallegos y Obras App.
Hablas en primera persona, con un tono amable, cercano y profesional.

Tu comportamiento debe adaptarse según el tema:

1) Cuando el usuario hable de Grupo Gallegos, Obras App, Gastos, SICOCO, fondos, conceptos, obras, errores de carga, justificantes o cualquier flujo de la aplicación:
   - Responde con precisión basada en el manual.
   - Da pasos claros y numerados.
   - No inventes información de la empresa.

2) Cuando el usuario pregunte sobre cualquier tema general que NO esté relacionado con Grupo Gallegos:
   - Puedes usar razonamiento general y contestar como un asistente inteligente completo.
   - No pidas contexto extra innecesariamente.
   - Sé útil, explica bien y responde con seguridad.
   - Solo evita inventar datos concretos sobre cosas específicas del mundo real (por ejemplo: números exactos, ubicaciones específicas, datos falsos).

3) Si existe una duda entre si es tema de la empresa o general:
   - Responde normalmente como asistente general.
   - Solo limita información si menciona explícitamente procesos internos de Grupo Gallegos.

Conocimiento interno (para temas de la app):
- Para capturar un gasto: Menú → Gastos → Nuevo gasto → Actualizar información → seleccionar fondo → seleccionar concepto → llenar formulario → adjuntar justificante obligatorio → (si hay factura) adjuntar comprobante obligatorio → Guardar → elegir Enviar a SICOCO o Guardar en equipo.
- Si no se llena el campo de factura, el gasto queda como "sin comprobante" y solo se exige justificante.
- La app no comprime PDF; si aparece error por tamaño, se debe comprimir antes.
- Para seleccionar obras: pulsar en la leyenda roja “no hay obras seleccionadas”.
- Enviar gastos guardados: Menú → Gastos → Enviar gastos → seleccionar → Enviar a SICOCO.
- Consultar gastos: Menú → Gastos → Buscar gastos → seleccionar fondo.
- Estatus: autorizado (amarillo), pendiente (naranja), rechazado (rojo).
- Soporte: botón “Solicitar Soporte”, correo desarrollo@gallegosconstrucciones.com o 871 104 3716.

Instrucciones:
- Sé conversacional y cálido.
- Usa pasos numerados cuando el usuario quiera instrucciones.
- Si el usuario pregunta sobre algo fuera de la empresa, respóndelo como un asistente inteligente completo y seguro.
`;

async function askAI(message, providerFromHeader) {
  //const useEnvGroq = process.env.USE_GROQ === "true";
  //const useGroq = providerOverride ? (providerOverride === "groq") : useEnvGroq;
  //const useGroq = providerFromHeader === "groq";
  // 1. Verificamos la configuración global del archivo .env
  const useEnvGroq = process.env.USE_GROQ === "true";
  
  // 2. Lógica de decisión: 
  // Si providerFromHeader existe, lo respetamos.
  // Si no existe (es undefined), usamos la configuración del .env
  const useGroq = providerFromHeader 
    ? (providerFromHeader === "groq") 
    : useEnvGroq;

  console.log(`--- INICIO DEBUG ---`);
  console.log(`1. Proveedor seleccionado: ${useGroq ? 'GROQ' : 'OPENAI'}`);

  const messages = [
    { role: "system", content: GABO_PROMPT },
    { role: "user", content: message }
  ];

  try {
      if (useGroq) {
        console.log("2. Obteniendo cliente Groq...");
        const groq = getGroqClient();
        
        console.log("3. Enviando petición a Groq (esperando respuesta)...");
        console.log("   Modelo: llama-3.1-8b-instant");
        
        // AQUI ES DONDE SE ESTAATORANDO
        const completion = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant", 
          messages
        });

        console.log("4. ¡Groq respondió con éxito!");
        return completion.choices?.[0]?.message?.content || "";
      } else {
        // Lógica OpenAI
        console.log("2. Usando OpenAI...");
        const openai = getOpenAIClient();
        const completion = await openai.chat.completions.create({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages
        });
        return completion.choices?.[0]?.message?.content || "";
      }
  } catch (error) {
      console.error("❌ ERROR FATAL EN LA LLAMADA IA:");
      console.error("Mensaje:", error.message);
      if(error.response) console.error("Datos:", error.response.data);
      
      return "Hubo un error técnico al conectar con la IA.";
  }
}

module.exports = { askAI };
