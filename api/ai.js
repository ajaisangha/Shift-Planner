// api/ai.js — Crash-proof Vercel Serverless Function (Gemini + Groq Free Tier)
async function safeJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: { message: text.slice(0, 200) || `HTTP ${response.status}` } };
  }
}

async function callGemini(apiKey, systemPrompt, messages) {
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content || "") }],
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: String(systemPrompt || "") }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
      }),
    }
  );

  const data = await safeJson(response);
  if (!response.ok) {
    throw new Error(data.error?.message || `Gemini HTTP ${response.status}`);
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
}

async function callGroq(apiKey, systemPrompt, messages) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: String(systemPrompt || "") },
        ...messages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.content || ""),
        })),
      ],
      temperature: 0.4,
      max_tokens: 700,
    }),
  });

  const data = await safeJson(response);
  if (!response.ok) {
    throw new Error(data.error?.message || `Groq HTTP ${response.status}`);
  }
  return data.choices?.[0]?.message?.content || "No response.";
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { provider = "gemini", systemPrompt = "", messages = [] } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Missing messages array" });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    if (provider === "groq") {
      if (!groqKey) return res.status(500).json({ error: "Missing GROQ_API_KEY in Vercel" });
      const reply = await callGroq(groqKey, systemPrompt, messages);
      return res.status(200).json({ reply, usedProvider: "groq" });
    }

    if (!geminiKey && groqKey) {
      const reply = await callGroq(groqKey, systemPrompt, messages);
      return res.status(200).json({ reply, usedProvider: "groq" });
    }
    if (!geminiKey) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY in Vercel" });
    }

    try {
      const reply = await callGemini(geminiKey, systemPrompt, messages);
      return res.status(200).json({ reply, usedProvider: "gemini" });
    } catch (geminiErr) {
      if (groqKey) {
        const reply = await callGroq(groqKey, systemPrompt, messages);
        return res.status(200).json({ reply, usedProvider: "groq" });
      }
      throw geminiErr;
    }
  } catch (err) {
    return res.status(500).json({ error: err?.message || String(err) });
  }
}