import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parsing support
  app.use(express.json());

  // Initialize Gemini client (Lazy initialization to prevent crashes if key is initially absent)
  let aiClient: GoogleGenAI | null = null;
  function getGeminiClient() {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is missing. Please configure it in your Settings > Secrets panel.");
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // --- API Routes ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Evaluate single transcript using Gemini (server-safe)
  app.post("/api/gemini/classify", async (req, res) => {
    const startTime = Date.now();
    try {
      const { snippet, promptTemplate, modelName, temperature } = req.body;
      
      if (!snippet) {
         res.status(400).json({ error: "Missing required parameter: snippet" });
         return;
      }

      // Check key
      if (!process.env.GEMINI_API_KEY) {
         res.status(400).json({ 
          error: "GEMINI_API_KEY is not configured. Please add your Gemini API key in the 'Secrets' panel in AI Studio settings." 
        });
        return;
      }

      const client = getGeminiClient();
      const modelToUse = modelName || "gemini-3.5-flash";
      const actualTemperature = typeof temperature === "number" ? temperature : 0.0; // low temp is ideal for classification

      // Format template snippet
      const formattedPrompt = promptTemplate.replace("{{snippet}}", snippet);

      // Call Gemini API
      const response = await client.models.generateContent({
        model: modelToUse,
        contents: formattedPrompt,
        config: {
          temperature: actualTemperature,
        },
      });

      const rawText = response.text || "";
      const latencyMs = Date.now() - startTime;

      res.json({
        rawText,
        latencyMs,
        success: true
      });
    } catch (err: any) {
      console.error("Gemini classification failed:", err);
      res.status(500).json({
        error: err.message || "An error occurred during Gemini API inference",
        latencyMs: Date.now() - startTime,
        success: false
      });
    }
  });

  // Proxy to public Ollama servers (for remote or tunneled local setups like ngrok)
  app.post("/api/ollama/classify-proxy", async (req, res) => {
    const startTime = Date.now();
    try {
      const { snippet, promptTemplate, modelName, ollamaUrl, temperature } = req.body;
      
      if (!snippet || !ollamaUrl) {
         res.status(400).json({ error: "Missing required parameters: snippet or ollamaUrl" });
         return;
      }

      const formattedPrompt = promptTemplate.replace("{{snippet}}", snippet);
      const actualTemperature = typeof temperature === "number" ? temperature : 0.0;

      // Call the external Ollama server
      const targetUrl = `${ollamaUrl.replace(/\/$/, '')}/api/generate`;
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName || "gemma4:e2b",
          prompt: formattedPrompt,
          stream: false,
          options: {
            temperature: actualTemperature,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama server returned status code ${response.status}`);
      }

      const data: any = await response.json();
      const rawText = data.response || "";
      const latencyMs = Date.now() - startTime;

      res.json({
        rawText,
        latencyMs,
        success: true
      });
    } catch (err: any) {
      console.error("Ollama proxy classification failed:", err);
      res.status(500).json({
        error: err.message || "Could not connect to the remote Ollama server. Check if the URL is correct and active.",
        latencyMs: Date.now() - startTime,
        success: false
      });
    }
  });

  // --- Vite Dev Server Middleware vs Production Static File Serving ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
