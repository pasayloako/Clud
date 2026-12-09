const express = require("express");
const path = require("path");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.MODEL || "claude-sonnet-5-5";
const SYSTEM = process.env.SYSTEM_PROMPT || "You are Lumen, a helpful and concise AI assistant.";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages array is required" });
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 1500,
      system: SYSTEM,
      messages: messages.map((m) => ({ role: m.role, content: String(m.content) })),
    });
    stream.on("text", (t) => res.write(t));
    await stream.finalMessage();
    res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) return res.status(500).json({ error: "Request failed" });
    res.write("\n\n[Something went wrong. Please try again.]");
    res.end();
  }
});

app.get("/health", (_req, res) => res.send("ok"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Lumen running on port ${PORT}`));
