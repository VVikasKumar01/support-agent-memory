# Hindsight-Powered Customer Support Agent with CascadeFlow 🧠💼

A CLI-based, persistent-memory customer support agent designed for SaaS companies. By combining the powers of **Hindsight** (for long-term vector memory recall across sessions) and **CascadeFlow** (for cost-efficient model routing, latency tracking, and LLM telemetry), this agent provides an exceptional user experience that skips repeating questions and understands prior billing, technical, and feature requests.

---

## 🚀 The Core Breakthrough: Memory-Driven Support

Traditional chatbot support restarts from a blank canvas on every conversation. This frustrates customers who have to repeat their issue details or explain their account histories over and over.

### The Contrast: Before vs. After Hindsight Memory

| Scenario | Without Memory ❌ (Standard LLM Agent) | With Hindsight Memory 🧠 (This Agent) |
| :--- | :--- | :--- |
| **First Turn** | Customer: *"I have a billing question."*<br>Agent: *"I can help with billing! What was the issue, and what is your account subscription details?"* | Customer: *"I have a billing question."*<br>Agent: *"I see that in January, we resolved an overcharge error with a subscription refund. Is this related to that refund, or do you have a new question?"* |
| **Technical Help** | Customer: *"My login is broken again."*<br>Agent: *"Oh no! Have you configured 2-Factor Authentication? Can you share your username?"* | Customer: *"My login is broken again."*<br>Agent: *"Sorry to hear that! I recall we reset your 2FA reset settings last week. Are you having trouble getting the code or is it a new error?"* |

---

## 🛠️ Tech Stack & Architecture

- **Language**: Python 3.10+
- **LLM Provider**: [Groq API](https://groq.com/) (Model: `llama-3.1-8b-instant` - extremely fast free tier)
- **Memory Engine**: [Hindsight](https://github.com/vectorize-io/hindsight) (Persistent long-term memories via cloud vector pipelines)
- **Runtime Coordinator**: [CascadeFlow](https://github.com/lemony-ai/cascadeflow) (Model routing, fallback policies, cost logging, and telemetry metrics)

---

## 📦 Directory Structure

```
support-agent/
├── main.py          # Interactive CLI chat loop
├── agent.py         # Main agent pipeline & system prompting
├── memory.py        # Hindsight REST API wrappers (recall & retain)
├── config.py        # Environment loader and validators
├── seed_data.py     # Script to preload demo memories
├── .env.example     # Configuration blueprint
└── README.md        # Documentation and walkthrough
```

---

## 🔧 Installation & Configuration

### 1. Install Dependencies
Execute the following to install required python packages:
```bash
pip install cascadeflow groq requests python-dotenv
```

### 2. Configure environment keys
Create a `.env` file inside the `support-agent/` directory (or copy `.env.example` as `.env`) and enter your credentials:
```env
GROQ_API_KEY=gsk_...
HINDSIGHT_API_KEY=hs_...
HINDSIGHT_PIPELINE_ID=pipe_...
```
*(Note: If you run the scripts without providing API keys, they will gracefully run in **High-Fidelity Simulation Mode** to showcase the full conversational story and telemetry output right in your terminal!)*

---

## 🎬 How to Run the Demo Story

To experience the true power of persistent memory, follow this 2-step sequence:

### Step 1: Pre-seed Conversational History
Run the seeding script to populate the past interactions database for the default user ID `demo_user` (including a previous January billing overcharge refund, 2FA reset, and a roadmap query for dark theme):
```bash
python seed_data.py
```

### Step 2: Boot the Support CLI
Start the conversational application:
```bash
python main.py
```

1. Press **Enter** at the startup prompt to accept the default user id `demo_user`.
2. Send your first message:
   ```text
   [demo_user] User: I have a billing question
   ```
3. **Watch the Magic happen!** The agent will query Hindsight, print out `[Memory: 3 interactions recalled]`, output CascadeFlow cost/latency metrics, and reply by contextually referencing the subscription overcharge and refund resolved in January!

---

## 🔗 Useful Links
- **Hindsight Cloud Repository**: [Hindsight on GitHub](https://github.com/vectorize-io/hindsight)
- **CascadeFlow Runtime**: [CascadeFlow on GitHub](https://github.com/lemony-ai/cascadeflow)
- **Vectorize Platform**: [Vectorize.io](https://vectorize.io/)
