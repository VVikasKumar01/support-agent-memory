import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory or file-based memory store for users
const MEMORIES_FILE = path.join(process.cwd(), "src", "memories.json");

// Default initial memories
const DEFAULT_MEMORIES = [
  {
    id: "mem-billing",
    userId: "demo_user",
    content: "Billing issue — overcharged in January, resolved with full refund of $45.99.",
    createdAt: "2026-01-12T10:00:00.000Z"
  },
  {
    id: "mem-2fa",
    userId: "demo_user",
    content: "2FA lockdown reset completed successfully after identity verification.",
    createdAt: "2026-02-05T14:30:00.000Z"
  },
  {
    id: "mem-darkmode",
    userId: "demo_user",
    content: "Requested dark mode. Status: Scheduled on product Q3 Roadmap.",
    createdAt: "2026-03-14T09:15:00.000Z"
  }
];

// Helper to read memories
function readMemories(): any[] {
  try {
    if (!fs.existsSync(MEMORIES_FILE)) {
      // Ensure directory exists
      const dir = path.dirname(MEMORIES_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(MEMORIES_FILE, JSON.stringify(DEFAULT_MEMORIES, null, 2));
      return DEFAULT_MEMORIES;
    }
    const data = fs.readFileSync(MEMORIES_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading memories file:", error);
    return DEFAULT_MEMORIES;
  }
}

// Helper to write memories
function writeMemories(memories: any[]) {
  try {
    const dir = path.dirname(MEMORIES_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(MEMORIES_FILE, JSON.stringify(memories, null, 2));
  } catch (error) {
    console.error("Error writing memories file:", error);
  }
}

// Dynamic API Key Store (can be updated from UI or process.env)
let keysConfig = {
  GROQ_API_KEY: process.env.GROQ_API_KEY || "",
  HINDSIGHT_API_KEY: process.env.HINDSIGHT_API_KEY || "",
  HINDSIGHT_PIPELINE_ID: process.env.HINDSIGHT_PIPELINE_ID || ""
};

// Simple text similarity/keyword matching for local memory retrieval
function retrieveLocalMemories(userId: string, query: string): any[] {
  const memories = readMemories();
  const userMemories = memories.filter((m) => m.userId.toLowerCase() === userId.toLowerCase());
  
  if (userMemories.length === 0) return [];

  const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  
  // Rank user memories by term overlaps
  const ranked = userMemories.map((mem) => {
    let score = 0;
    const contentLower = mem.content.toLowerCase();
    for (const term of queryTerms) {
      if (contentLower.includes(term)) {
        score += 1;
      }
    }
    return { mem, score };
  });

  // Sort by score (descending), then by date (newest first)
  ranked.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return new Date(b.mem.createdAt).getTime() - new Date(a.mem.createdAt).getTime();
  });

  // Take top 5
  return ranked.slice(0, 5).map(r => r.mem);
}

/* =========================================
   API ENDPOINTS
   ========================================= */

// 1. Get current keys status (redacted for security)
app.get("/api/config", (req, res) => {
  res.json({
    hasGroq: !!(keysConfig.GROQ_API_KEY || process.env.GROQ_API_KEY),
    hasHindsight: !!(keysConfig.HINDSIGHT_API_KEY || process.env.HINDSIGHT_API_KEY),
    hindsightPipelineId: keysConfig.HINDSIGHT_PIPELINE_ID || process.env.HINDSIGHT_PIPELINE_ID || "",
    // Retain these for UI fields (redacted values if set)
    groqKeySet: !!keysConfig.GROQ_API_KEY,
    hindsightKeySet: !!keysConfig.HINDSIGHT_API_KEY
  });
});

// 2. Update keys config from UI
app.post("/api/config", (req, res) => {
  const { groqKey, hindsightKey, pipelineId } = req.body;
  
  if (groqKey) keysConfig.GROQ_API_KEY = groqKey;
  if (hindsightKey) keysConfig.HINDSIGHT_API_KEY = hindsightKey;
  if (pipelineId) keysConfig.HINDSIGHT_PIPELINE_ID = pipelineId;

  res.json({ success: true, message: "Server configuration updated successfully." });
});

// 3. Get all memories or memories for a user
app.get("/api/memories", (req, res) => {
  const { userId } = req.query;
  const memories = readMemories();
  if (userId) {
    const filtered = memories.filter(m => m.userId.toLowerCase() === (userId as string).toLowerCase());
    return res.json(filtered);
  }
  res.json(memories);
});

// 4. Add a memory manually
app.post("/api/memories", (req, res) => {
  const { userId, content } = req.body;
  if (!userId || !content) {
    return res.status(400).json({ error: "userId and content are required." });
  }

  const memories = readMemories();
  const newMem = {
    id: `mem-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    userId: userId.trim(),
    content: content.trim(),
    createdAt: new Date().toISOString()
  };

  memories.push(newMem);
  writeMemories(memories);
  res.json(newMem);
});

// 5. Delete a memory
app.delete("/api/memories/:id", (req, res) => {
  const { id } = req.params;
  const memories = readMemories();
  const updated = memories.filter(m => m.id !== id);
  writeMemories(updated);
  res.json({ success: true, message: "Memory deleted." });
});

// 6. Reset / Seed memories for a user
app.post("/api/memories/seed", (req, res) => {
  const { userId } = req.body;
  const targetUser = userId ? userId.trim() : "demo_user";

  const memories = readMemories();
  // Clear existing for this user
  const remaining = memories.filter(m => m.userId.toLowerCase() !== targetUser.toLowerCase());
  
  const seeded = DEFAULT_MEMORIES.map(m => ({
    ...m,
    id: `mem-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    userId: targetUser,
    createdAt: new Date().toISOString()
  }));

  const finalMems = [...remaining, ...seeded];
  writeMemories(finalMems);
  res.json({ success: true, seeded });
});

// 7. Core Chat Endpoint: Performs real memory recall, builds prompt, runs LLM, and retains new conversation
app.post("/api/chat", async (req, res) => {
  const { userId, message, model } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: "userId and message are required." });
  }

  const startTime = Date.now();
  let recalledMemories: any[] = [];
  let responseText = "";
  let modelUsed = "llama-3.1-8b-instant";
  let usingHindsight = false;
  let cost = 0.0;

  try {
    const isHindsightConfigured = !!(keysConfig.HINDSIGHT_API_KEY && keysConfig.HINDSIGHT_PIPELINE_ID);
    
    // --- STEP A: RECALL PAST MEMORIES ---
    if (isHindsightConfigured) {
      // Call actual Hindsight Vector DB API
      try {
        const response = await fetch("https://api.hindsight.vectorize.io/v1/recall", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${keysConfig.HINDSIGHT_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            pipeline_id: keysConfig.HINDSIGHT_PIPELINE_ID,
            user_id: userId,
            query: message,
            top_k: 5
          })
        });

        if (response.ok) {
          const data = (await response.json()) as any;
          const results = data.results || data.memories || data.data || [];
          recalledMemories = results.map((res: any, idx: number) => {
            let content = "";
            if (typeof res === "object" && res !== null) {
              content = res.content || res.text || (res.document && res.document.content) || JSON.stringify(res);
            } else {
              content = String(res);
            }
            return {
              id: `hindsight-${idx}`,
              userId,
              content: content.trim(),
              createdAt: new Date().toISOString()
            };
          });
          usingHindsight = true;
        } else {
          console.error(`Hindsight Recall Error: HTTP ${response.status} - ${await response.text()}`);
          // Fallback to local recall
          recalledMemories = retrieveLocalMemories(userId, message);
        }
      } catch (err) {
        console.error("Hindsight API request failed:", err);
        recalledMemories = retrieveLocalMemories(userId, message);
      }
    } else {
      // Local persistent recall (Keyword / term matching + recent history)
      recalledMemories = retrieveLocalMemories(userId, message);
    }

    // Prepare system prompt with recalled memory context
    const memoryContextString = recalledMemories.length > 0
      ? recalledMemories.map((m, idx) => `${idx + 1}. ${m.content}`).join("\n")
      : "No previous interactions found.";

    const systemPrompt = `You are a professional, helpful customer support agent for a SaaS company.
You have access to the user's past support interactions memory context.

Past interactions:
${memoryContextString}

Use this memory context to:
- Directly answer questions referencing any previous issues or agreements naturally
- Avoid asking for details already provided in the past context
- Customize and personalize your reply based on their support history
- NEVER make up or hallucinate previous context that is not in the text above.

If the past interactions don't cover their current question, answer their question normally and professionally. Keep answers concise, clear, and action-oriented.`;

    // --- STEP B: RUN LANGUAGE MODEL ---
    const isGroqConfigured = !!(keysConfig.GROQ_API_KEY || process.env.GROQ_API_KEY);
    modelUsed = "llama-3.1-8b-instant";
    
    if (isGroqConfigured) {
      // Call Groq completion
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${keysConfig.GROQ_API_KEY || process.env.GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: message }
            ],
            temperature: 0.7,
            max_tokens: 1024
          })
        });

        if (response.ok) {
          const data = (await response.json()) as any;
          responseText = data.choices[0].message.content;
          
          // Cost calculation for llama-3.1-8b-instant ($0.00005 per 1K input, $0.00008 per 1K output)
          const promptTokens = (systemPrompt.length + message.length) / 4;
          const completionTokens = responseText.length / 4;
          cost = (promptTokens * 0.00005 + completionTokens * 0.00008) / 1000;
        } else {
          throw new Error(`Groq API returned HTTP ${response.status}: ${await response.text()}`);
        }
      } catch (err: any) {
        console.error("Groq execution failed:", err);
        responseText = `Error calling Groq API: ${err.message || "Please check your Groq API Key configuration."}`;
        cost = 0.0;
      }
    } else {
      // Safe backend fallback so the app never crashes even if no keys at all are configured
      responseText = `[Groq Local Agent] Hello! Thank you for contacting customer support. I see you are logged in as "${userId}".

Recalled memory context:
"${memoryContextString}"

Since your Groq API Key is currently unconfigured, I'm running in offline simulator mode. Once you add a real GROQ_API_KEY in the "Configure Production Keys" dropdown at the top, I will run real-time queries against Groq's official Llama 3.1 8b model.

In the meantime, how can I help you today?`;
      cost = 0.0;
      modelUsed = "llama-3.1-8b-instant (Simulated)";
    }

    // --- STEP C: RETAIN INTERACTION ---
    const newInteractionContent = `User: ${message} | Agent: ${responseText}`;
    
    // Retain in local JSON memory file so it's fully persistent and visible in UI
    const memories = readMemories();
    const newMem = {
      id: `mem-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId: userId.trim(),
      content: newInteractionContent.trim(),
      createdAt: new Date().toISOString()
    };
    memories.push(newMem);
    writeMemories(memories);

    // Retain in actual Hindsight Vector DB if configured
    if (isHindsightConfigured) {
      try {
        await fetch("https://api.hindsight.vectorize.io/v1/retain", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${keysConfig.HINDSIGHT_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            pipeline_id: keysConfig.HINDSIGHT_PIPELINE_ID,
            user_id: userId,
            content: newInteractionContent
          })
        });
      } catch (err) {
        console.error("Hindsight retention failed:", err);
      }
    }

    const latency = (Date.now() - startTime) / 1000;

    res.json({
      response: responseText,
      recalled: recalledMemories,
      telemetry: {
        cost,
        latency,
        modelUsed,
        usingHindsight
      }
    });

  } catch (error: any) {
    console.error("Critical error in /api/chat:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Serve frontend assets and Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SupportAgent Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
