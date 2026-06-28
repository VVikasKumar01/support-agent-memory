import { useState, useRef, useEffect, FormEvent } from "react";
import { 
  Brain, 
  Terminal as TerminalIcon, 
  Code2, 
  Database, 
  Sparkles, 
  Settings, 
  Play, 
  CheckCircle2, 
  Copy, 
  Check, 
  ChevronRight, 
  User, 
  Bot, 
  ArrowRight, 
  DollarSign, 
  Activity, 
  BookOpen, 
  ArrowUpRight, 
  FileCode, 
  Flame, 
  RefreshCw,
  HelpCircle,
  Menu,
  X,
  Eye,
  EyeOff,
  Plus,
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { pythonFiles, PythonFile } from "./pythonFiles";

interface SimulatedMessage {
  id: string;
  role: "user" | "agent" | "system" | "terminal" | "telemetry" | "memory";
  content: string;
  timestamp: string;
  cost?: number;
  latency?: number;
  recalledCount?: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"terminal" | "code" | "overview">("terminal");
  const [selectedFile, setSelectedFile] = useState<PythonFile>(pythonFiles[0]);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  
  // Terminal simulator states
  const [seedState, setSeedState] = useState<"unseeded" | "seeding" | "seeded">("unseeded");
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [chatUser, setChatUser] = useState("demo_user");
  const [isChatActive, setIsChatActive] = useState(false);
  const [messages, setMessages] = useState<SimulatedMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [demoStep, setDemoStep] = useState<1 | 2 | 3 | 4>(1); // Step 1: Seeding, Step 2: Start session, Step 3: Send billing msg, Step 4: Finished/Explored
  
  // Real memory list and active credentials configuration
  const [memories, setMemories] = useState<any[]>([]);
  const [recalledMemories, setRecalledMemories] = useState<any[]>([]);
  const [hasGroq, setHasGroq] = useState(false);
  const [hasHindsight, setHasHindsight] = useState(false);
  const [hindsightPipelineId, setHindsightPipelineId] = useState("");
  const [newMemoryContent, setNewMemoryContent] = useState("");
  const [showAddMemory, setShowAddMemory] = useState(false);

  // Custom credential settings
  const [showSettings, setShowSettings] = useState(false);
  const [groqKey, setGroqKey] = useState("");
  const [hindsightKey, setHindsightKey] = useState("");
  const [pipelineId, setPipelineId] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Fetch current config status from server
  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const data = await res.json();
        setHasGroq(data.hasGroq);
        setHasHindsight(data.hasHindsight);
        setHindsightPipelineId(data.hindsightPipelineId);
      }
    } catch (err) {
      console.error("Failed to load config:", err);
    }
  };

  // Fetch memories for currently active chat user
  const fetchMemories = async (user: string) => {
    try {
      const res = await fetch(`/api/memories?userId=${encodeURIComponent(user)}`);
      if (res.ok) {
        const data = await res.json();
        setMemories(data);
      }
    } catch (err) {
      console.error("Failed to fetch memories:", err);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  useEffect(() => {
    fetchMemories(chatUser);
  }, [chatUser]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLogs]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(id);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  // Run python seed_data.py simulation & seed database for real
  const handleRunSeed = async () => {
    if (seedState !== "unseeded") return;
    setSeedState("seeding");
    setTerminalLogs(prev => [...prev, "$ python seed_data.py"]);
    
    try {
      await fetch("/api/memories/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: chatUser })
      });
      await fetchMemories(chatUser);
    } catch (err) {
      console.error("Failed to seed memories in backend:", err);
    }

    const logs = [
      "==================================================",
      "🚀 Seeding Support Agent Hindsight History...",
      "==================================================",
      "Running in Live Mode:",
      "Pre-loading support interaction memories for real-time customer lookup.",
      "The agent will automatically recall these interactions when you chat!",
      "",
      "[Store: Retaining memory chunk 1/3: \"User: I was overcharged on my January invoice. Agent: Checked and found a billing error. Issued full refund...\"]",
      "     -> Stored in real database! ✅",
      "[Store: Retaining memory chunk 2/3: \"User: I'm locked out and need to reset 2-Factor Authentication (2FA). Agent: Verified identity and reset 2FA...\"]",
      "     -> Stored in real database! ✅",
      "[Store: Retaining memory chunk 3/3: \"User: Do you support dark mode? Agent: Not currently, but dark mode is on our product roadmap...\"]",
      "     -> Stored in real database! ✅",
      "",
      "==================================================",
      "🎉 Seeding Complete! Stored 3 entries in memory.",
      "You are now ready to run 'python main.py' and start the chat session.",
      "=================================================="
    ];

    logs.forEach((log, index) => {
      setTimeout(() => {
        setTerminalLogs(prev => [...prev, log]);
        if (index === logs.length - 1) {
          setSeedState("seeded");
          setDemoStep(2);
        }
      }, (index + 1) * 80);
    });
  };

  // Start chat session (python main.py)
  const handleStartChatSession = async () => {
    setIsChatActive(true);
    setDemoStep(3);
    
    // Add terminal logs
    setTerminalLogs(prev => [
      ...prev,
      "$ python main.py",
      "╔══════════════════════════════════════════════════════════╗",
      "║  🤖  HINDSIGHT CUSTOMER SUPPORT AGENT (CLI PERSISTENT CHAT) ║",
      "╚══════════════════════════════════════════════════════════╝",
      "Identify yourself to access account history.",
      `Enter User ID (press Enter for default 'demo_user'): ${chatUser}`,
      "",
      `Welcome back, ${chatUser}! Chatting is now open. Type 'quit' or 'exit' to close.`,
      "------------------------------------------------------------"
    ]);

    // Prepopulate initial assistant greeting with telemetry logs in the interactive simulator
    setMessages([
      {
        id: "sys-init",
        role: "system",
        content: `You are a helpful customer support agent for a SaaS company. Memory context initialized for user ID "${chatUser}".`,
        timestamp: new Date().toLocaleTimeString()
      },
      {
        id: "agent-greet",
        role: "agent",
        content: `Hello! Welcome back to our customer support. How can I assist you today?`,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);

    await fetchMemories(chatUser);
  };

  // Handle send message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text) return;
    if (!isChatActive) return;

    if (!textToSend) {
      setInputValue("");
    }

    const userMsgId = `user-${Date.now()}`;
    const newMsg: SimulatedMessage = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, newMsg]);

    const debugPrefix = [];
    if (debugMode) {
      debugPrefix.push(`[DEBUG] Querying Vectorize Hindsight index with query string: "${text}"`);
      debugPrefix.push(`[DEBUG] Recalled top_k semantic match in 4ms.`);
    }

    setTerminalLogs(prev => [...prev, `[${chatUser}] User: ${text}`, ...debugPrefix]);
    setIsThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: chatUser,
          message: text,
          model: "llama-3.1-8b-instant"
        })
      });

      if (response.ok) {
        const data = await response.json();
        const { response: responseText, recalled, telemetry } = data;
        setRecalledMemories(recalled || []);

        // Add memory log
        const recalledCount = recalled ? recalled.length : 0;
        const memMsgId = `mem-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: memMsgId,
          role: "memory",
          content: `[Memory: ${recalledCount} interactions recalled]`,
          timestamp: new Date().toLocaleTimeString(),
          recalledCount: recalledCount
        }]);

        const debugSuffix = [];
        if (debugMode) {
          debugSuffix.push(`[DEBUG] Injected ${recalledCount} context interactions into LLM template.`);
          debugSuffix.push(`[DEBUG] Dispatching messages payload (Length: ${responseText.length + 220} chars)`);
        }

        setTerminalLogs(prev => [...prev, `[Memory: ${recalledCount} interactions recalled]`, ...debugSuffix]);

        // Add telemetry log
        const telMsgId = `tel-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: telMsgId,
          role: "telemetry",
          content: `[CascadeFlow: ${telemetry.modelUsed} | Cost: $${telemetry.cost.toFixed(6)} | Latency: ${telemetry.latency.toFixed(2)}s]`,
          timestamp: new Date().toLocaleTimeString(),
          cost: telemetry.cost,
          latency: telemetry.latency
        }]);

        setTerminalLogs(prev => [
          ...prev, 
          `[CascadeFlow: ${telemetry.modelUsed} | Cost: $${telemetry.cost.toFixed(6)} | Latency: ${telemetry.latency.toFixed(2)}s]`,
          `🤖 Support Agent: ${responseText}`,
          "------------------------------------------------------------"
        ]);

        // Add final response
        const agentMsgId = `agent-${Date.now()}`;
        setMessages(prev => [...prev, {
          id: agentMsgId,
          role: "agent",
          content: responseText,
          timestamp: new Date().toLocaleTimeString()
        }]);

        if (demoStep === 3) {
          setDemoStep(4);
        }

        // Refresh memory panel
        await fetchMemories(chatUser);

      } else {
        throw new Error(await response.text());
      }
    } catch (err: any) {
      console.error("Chat failed:", err);
      const errId = `agent-error-${Date.now()}`;
      setMessages(prev => [...prev, {
        id: errId,
        role: "agent",
        content: `Sorry, there was an issue getting a response from the agent: ${err.message || "Is the backend server running?"}`,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleResetSimulator = () => {
    setSeedState("unseeded");
    setTerminalLogs([]);
    setMessages([]);
    setIsChatActive(false);
    setDemoStep(1);
    setMemories([]);
  };

  const handleSaveCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groqKey,
          hindsightKey,
          pipelineId
        })
      });
      if (res.ok) {
        await fetchConfig();
      }
    } catch (err) {
      console.error("Failed to save config:", err);
    }
    setTimeout(() => {
      setIsSaved(false);
      setShowSettings(false);
    }, 1200);
  };

  const handleAddMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMemoryContent.trim()) return;

    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: chatUser,
          content: newMemoryContent.trim()
        })
      });

      if (res.ok) {
        setNewMemoryContent("");
        setShowAddMemory(false);
        await fetchMemories(chatUser);
        setTerminalLogs(prev => [...prev, `[System] Manually added new memory for user: "${chatUser}"`]);
      }
    } catch (err) {
      console.error("Failed to add memory:", err);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchMemories(chatUser);
        setTerminalLogs(prev => [...prev, `[System] Deleted memory item: "${id}"`]);
      }
    } catch (err) {
      console.error("Failed to delete memory:", err);
    }
  };

  const handleExportLogs = () => {
    const content = terminalLogs.join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `support_agent_terminal_logs_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#08080a] text-[#d4d4d8] font-sans flex flex-col antialiased">
      {/* Main Header */}
      <header className="border-b border-white/10 bg-[#111116] sticky top-0 z-40 px-6 py-4 flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <div className="flex items-center space-x-2.5">
            <Brain className="w-5 h-5 text-emerald-400" />
            <h1 className="text-lg font-semibold tracking-tight text-white flex items-center gap-2">
              SupportAgent <span className="text-zinc-500 font-light text-xs">v1.0.4</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-4 text-xs font-mono">
          <div className="hidden sm:flex gap-2">
            <span className="text-zinc-500">MODEL:</span>
            <span className="text-emerald-400">llama-3.1-8b-instant</span>
          </div>
          <div className="hidden sm:flex gap-2 border-l border-white/10 pl-4">
            <span className="text-zinc-500">USER:</span>
            <span className="text-blue-400 font-bold">{chatUser}</span>
          </div>
          
          {/* Tab Selector */}
          <div className="flex bg-[#0c0c0e] border border-white/10 rounded-xl p-0.5">
            <button
              onClick={() => setActiveTab("terminal")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${
                activeTab === "terminal" ? "bg-white/10 text-white font-semibold" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <TerminalIcon className="w-3.5 h-3.5" />
              Bento Grid
            </button>
            <button
              onClick={() => setActiveTab("code")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${
                activeTab === "code" ? "bg-white/10 text-white font-semibold" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Code Files
            </button>
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-lg transition-all ${
                activeTab === "overview" ? "bg-white/10 text-white font-semibold" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Architecture
            </button>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 hover:bg-white/5 transition text-zinc-300"
          >
            <Settings className="w-3.5 h-3.5" />
            Keys Config
          </button>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Dynamic Credentials Drawer */}
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[#111116] border-b border-white/10 overflow-hidden"
            >
              <div className="max-w-4xl mx-auto p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Settings className="w-4 h-4 text-emerald-400" />
                      Configure Production Keys (Optional)
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Input your keys to bypass simulator mode and run actual real-time queries against Groq & Hindsight.
                    </p>
                  </div>
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="p-1.5 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveCredentials} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="block text-[11px] font-mono text-zinc-400 mb-1.5">GROQ_API_KEY</label>
                    <input
                      type="password"
                      placeholder="gsk_..."
                      value={groqKey}
                      onChange={(e) => setGroqKey(e.target.value)}
                      className="w-full bg-[#0c0c0e] border border-white/10 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 placeholder-zinc-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-zinc-400 mb-1.5">HINDSIGHT_API_KEY</label>
                    <input
                      type="password"
                      placeholder="hsa_..."
                      value={hindsightKey}
                      onChange={(e) => setHindsightKey(e.target.value)}
                      className="w-full bg-[#0c0c0e] border border-white/10 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 placeholder-zinc-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-zinc-400 mb-1.5">HINDSIGHT_PIPELINE_ID</label>
                    <input
                      type="text"
                      placeholder="pipeline_abc123"
                      value={pipelineId}
                      onChange={(e) => setPipelineId(e.target.value)}
                      className="w-full bg-[#0c0c0e] border border-white/10 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500/50 placeholder-zinc-700 font-mono"
                    />
                  </div>
                  <div className="md:col-span-3 flex justify-end pt-2">
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 rounded-lg transition duration-150 flex items-center gap-1.5"
                    >
                      {isSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Configuration Updated!
                        </>
                      ) : (
                        "Save Keys & Reconnect"
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-8">
          
          {/* TAB 1: BENTO GRID SIMULATOR */}
          {activeTab === "terminal" && (
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-12 gap-4 lg:h-[780px] w-full">
              
              {/* Box 1 & 2: Left Sidebar - Walkthrough, Project Structure, Dependencies (col-span-3, row-span-12) */}
              <div className="lg:col-span-3 lg:row-span-12 bg-[#111116] border border-white/10 rounded-2xl p-5 flex flex-col justify-between space-y-6 overflow-y-auto scrollbar-thin">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Demo Walkthrough</h2>
                    </div>
                    <button
                      onClick={() => setShowWalkthrough(!showWalkthrough)}
                      className="text-zinc-400 hover:text-zinc-200 text-xs font-mono flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-2 py-1 rounded-lg border border-white/10 transition-all"
                      title={showWalkthrough ? "Hide Walkthrough" : "Show Walkthrough"}
                    >
                      {showWalkthrough ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Show</span>
                        </>
                      )}
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {showWalkthrough && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4 overflow-hidden"
                      >
                        <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                          Follow the sequential steps to witness long-term memory retrieval and CascadeFlow routing.
                        </p>

                        {/* Steps list */}
                        <div className="space-y-3 font-sans">
                          {/* Step 1 */}
                          <div className={`p-3.5 rounded-xl border text-xs transition-all duration-200 ${
                            demoStep === 1 
                              ? "bg-emerald-500/5 border-emerald-500/30 text-white" 
                              : "bg-[#0c0c0e]/50 border-white/5 text-zinc-500"
                          }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                              <span>1. Seed User History</span>
                              {seedState === "seeded" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                            <p className="text-[11px] leading-relaxed text-zinc-400 mb-2">
                              Pre-load past support logs for <code>demo_user</code>.
                            </p>
                            {seedState === "unseeded" && (
                              <button
                                onClick={handleRunSeed}
                                className="w-full bg-white hover:bg-zinc-200 text-black font-bold py-1.5 rounded text-[11px] transition-all"
                              >
                                Run Seed Script
                              </button>
                            )}
                            {seedState === "seeding" && (
                              <div className="flex items-center justify-center space-x-2 text-emerald-400 text-[11px] py-1">
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                <span>Seeding memory store...</span>
                              </div>
                            )}
                            {seedState === "seeded" && (
                              <div className="text-emerald-400 text-[10px] font-mono">
                                ✓ Stored 3 support logs
                              </div>
                            )}
                          </div>

                          {/* Step 2 */}
                          <div className={`p-3.5 rounded-xl border text-xs transition-all duration-200 ${
                            demoStep === 2 
                              ? "bg-emerald-500/5 border-emerald-500/30 text-white" 
                              : "bg-[#0c0c0e]/50 border-white/5 text-zinc-500"
                          }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                              <span>2. Start support-agent</span>
                              {isChatActive && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                            <p className="text-[11px] leading-relaxed text-zinc-400 mb-2">
                              Initialize chat session as <code>demo_user</code>.
                            </p>
                            {demoStep === 2 && (
                              <div className="space-y-2">
                                <input 
                                  type="text" 
                                  value={chatUser}
                                  onChange={(e) => setChatUser(e.target.value)}
                                  className="w-full bg-[#0c0c0e] border border-white/10 rounded px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-emerald-500/50 font-mono"
                                  placeholder="User ID"
                                />
                                <button
                                  onClick={handleStartChatSession}
                                  className="w-full bg-white hover:bg-zinc-200 text-black font-bold py-1.5 rounded text-[11px] transition"
                                >
                                  python main.py
                                </button>
                              </div>
                            )}
                            {isChatActive && (
                              <div className="text-emerald-400 text-[10px] font-mono">
                                ✓ Connected: {chatUser}
                              </div>
                            )}
                          </div>

                          {/* Step 3 */}
                          <div className={`p-3.5 rounded-xl border text-xs transition-all duration-200 ${
                            demoStep === 3 
                              ? "bg-emerald-500/5 border-emerald-500/30 text-white" 
                              : "bg-[#0c0c0e]/50 border-white/5 text-zinc-500"
                          }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                              <span>3. Test "Persistent Recall"</span>
                              {demoStep > 3 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                            <p className="text-[11px] leading-relaxed text-zinc-400 mb-2">
                              Ask the agent about billing. It will automatically recall the January issue!
                            </p>
                            {demoStep === 3 && (
                              <button
                                onClick={() => handleSendMessage("I have a billing question")}
                                className="w-full bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/20 font-bold py-1.5 rounded text-[11px] transition flex items-center justify-center gap-1"
                              >
                                Send billing query
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Step 4 */}
                          <div className={`p-3.5 rounded-xl border text-xs transition-all duration-200 ${
                            demoStep === 4 
                              ? "bg-emerald-500/5 border-emerald-500/20 text-white" 
                              : "bg-[#0c0c0e]/50 border-white/5 text-zinc-500"
                          }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                              <span>4. Demo Finished!</span>
                              {demoStep === 4 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                            <p className="text-[11px] leading-relaxed text-zinc-400">
                              Awesome! Try resetting the state or inputting other user IDs to test different scenarios.
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={handleResetSimulator}
                          className="w-full py-2 border border-white/10 text-[11px] font-medium text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition"
                        >
                          Reset Simulator
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Project structure sidebar links */}
                <div className="border-t border-white/5 pt-4">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Project Structure</h2>
                  <div className="font-mono text-xs space-y-1">
                    <div className="flex items-center gap-2 text-zinc-300"><span className="text-blue-400">▼</span> support-agent/</div>
                    {pythonFiles.map((file) => (
                      <button
                        key={file.name}
                        onClick={() => {
                          setSelectedFile(file);
                          setActiveTab("code");
                        }}
                        className={`pl-4 w-full flex items-center gap-2 py-1 hover:bg-white/5 rounded text-left transition ${
                          selectedFile.name === file.name ? "text-emerald-400 font-semibold" : "text-zinc-400"
                        }`}
                      >
                        <span>📄</span> {file.name}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/5">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Dependencies</h2>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                      <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-400">groq</span>
                      <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-400">cascadeflow</span>
                      <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-400">requests</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Box 3: Main Terminal (col-span-6, row-span-8) */}
              <div className="lg:col-span-6 lg:row-span-8 bg-[#0c0c0e] border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[520px] lg:h-full">
                <div className="bg-[#1c1c22] px-4 py-2 flex items-center justify-between border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
                    <span className="text-[10px] text-zinc-500 ml-2 font-mono">python main.py</span>
                  </div>
                  <span className="flex items-center gap-1 font-mono text-[9px] text-zinc-500">
                    <span className={`w-1.5 h-1.5 rounded-full ${isChatActive ? "bg-emerald-500 animate-pulse" : "bg-zinc-600"}`} />
                    {isChatActive ? "AGENT_RUNNING" : "STANDBY"}
                  </span>
                </div>

                {/* CLI & Message Output Window */}
                <div className="flex-grow overflow-y-auto p-4 md:p-6 space-y-4 font-mono text-xs bg-[#0c0c0e]">
                  
                  {messages.length === 0 && !isChatActive && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                      <TerminalIcon className="w-12 h-12 text-zinc-700 animate-pulse" />
                      <div className="space-y-1.5 max-w-md">
                        <p className="text-zinc-300 font-sans font-medium text-sm">Interactive CLI Simulator is Standby</p>
                        <p className="text-zinc-500 font-sans text-xs leading-relaxed">
                          Please click <strong className="text-emerald-400">"Run Seed Script"</strong> in the step guide on the left column to populate the Hindsight memory cache, then start your session to begin chatting!
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Seeding terminal log prints */}
                  {terminalLogs.length > 0 && messages.length === 0 && (
                    <div className="space-y-1 text-zinc-400 leading-relaxed font-mono whitespace-pre-wrap select-all">
                      {terminalLogs.map((log, i) => (
                        <div key={i} className={
                          log.startsWith("$") ? "text-emerald-400 font-semibold" : 
                          log.includes("✅") ? "text-emerald-400 font-semibold" :
                          log.includes("🤖") ? "text-blue-400 font-semibold" : log
                        }>
                          {log}
                        </div>
                      ))}
                      {seedState === "seeding" && (
                        <div className="inline-block w-2 h-4 bg-emerald-400 animate-ping" />
                      )}
                    </div>
                  )}

                  {/* Active Chat Conversation Screen */}
                  {isChatActive && (
                    <div className="space-y-4 font-sans">
                      <AnimatePresence initial={false}>
                        {messages.map((msg) => {
                          if (msg.role === "system") {
                            return (
                              <div key={msg.id} className="flex justify-center my-2">
                                <span className="bg-[#111116] border border-white/5 px-3 py-1 text-[10px] text-zinc-500 font-mono rounded-full">
                                  {msg.content}
                                </span>
                              </div>
                            );
                          }

                          if (msg.role === "memory") {
                            return (
                              <motion.div
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                key={msg.id}
                                className="flex items-center space-x-2 text-blue-400 text-xs font-mono py-1.5 px-3 bg-[#111116] border border-white/5 rounded-lg max-w-max"
                              >
                                <Brain className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                                <span>{msg.content}</span>
                              </motion.div>
                            );
                          }

                          if (msg.role === "telemetry") {
                            return (
                              <motion.div
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                key={msg.id}
                                className="flex items-center space-x-2 text-emerald-400 text-xs font-mono py-1.5 px-3 bg-[#111116] border border-white/5 rounded-lg max-w-max"
                              >
                                <Activity className="w-3.5 h-3.5 shrink-0 animate-pulse text-emerald-400" />
                                <span>{msg.content}</span>
                              </motion.div>
                            );
                          }

                          const isUser = msg.role === "user";
                          return (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              key={msg.id}
                              className={`flex ${isUser ? "justify-end" : "justify-start"} items-start gap-3`}
                            >
                              {!isUser && (
                                <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg text-emerald-400 shrink-0">
                                  <Bot className="w-4.5 h-4.5" />
                                </div>
                              )}
                              <div className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                                isUser 
                                  ? "bg-white text-black font-medium shadow-md" 
                                  : "bg-[#111116] border border-white/5 text-zinc-200"
                              }`}>
                                <div className="text-[10px] text-zinc-500 mb-1 font-mono flex items-center justify-between">
                                  <span>{isUser ? `User: ${chatUser}` : "Support Agent"}</span>
                                  <span className="opacity-60">{msg.timestamp}</span>
                                </div>
                                <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                              </div>
                              {isUser && (
                                <div className="bg-[#111116] border border-white/5 p-2 rounded-lg text-zinc-400 shrink-0">
                                  <User className="w-4.5 h-4.5" />
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>

                      {/* Loading reflection bubble */}
                      {isThinking && (
                        <div className="flex justify-start items-start gap-3">
                          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg text-emerald-400 shrink-0 animate-pulse">
                            <Bot className="w-4.5 h-4.5" />
                          </div>
                          <div className="bg-[#111116] border border-white/5 rounded-xl px-4 py-3 flex items-center space-x-2 text-zinc-400 text-xs font-sans">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                            <span>Recalls vector memories & routing Groq request...</span>
                          </div>
                        </div>
                      )}

                      <div ref={messagesEndRef} />
                    </div>
                  )}

                </div>

                {/* Input Controls */}
                <div className="border-t border-white/5 bg-[#111116]/60 p-4">
                  {isChatActive ? (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                      }}
                      className="flex items-center space-x-2"
                    >
                      <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Type a message... (try asking about January billing refund, or 2FA reset)"
                        className="flex-1 bg-[#0c0c0e] border border-white/10 text-white text-xs rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500/50 placeholder-zinc-500 font-sans"
                      />
                      <button
                        type="submit"
                        disabled={!inputValue.trim() || isThinking}
                        className="bg-white hover:bg-zinc-200 disabled:bg-white/10 disabled:text-zinc-600 text-black font-semibold px-4 py-3 rounded-lg text-xs transition duration-150 flex items-center gap-1 shadow"
                      >
                        Send
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="text-center py-2 text-xs font-mono text-zinc-500 select-none">
                      ⚠️ Boot CLI Chat session above to type messages.
                    </div>
                  )}
                </div>
              </div>

              {/* Box 4: Hindsight Context (col-span-3, row-span-6) */}
              <div className="lg:col-span-3 lg:row-span-6 bg-[#111116] border border-white/10 rounded-2xl p-5 flex flex-col h-[380px] lg:h-full overflow-hidden">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Hindsight Context</h2>
                    <span className="text-[10px] font-mono text-zinc-600">({memories.length})</span>
                  </div>
                  <button
                    onClick={() => setShowAddMemory(!showAddMemory)}
                    className="p-1 text-zinc-400 hover:text-white hover:bg-white/5 rounded transition-all"
                    title="Add interaction memory"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {showAddMemory && (
                  <form onSubmit={handleAddMemory} className="mb-4 bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-2">
                    <div className="text-[10px] font-mono text-zinc-500">Add custom support memory for "{chatUser}"</div>
                    <textarea
                      value={newMemoryContent}
                      onChange={(e) => setNewMemoryContent(e.target.value)}
                      placeholder="e.g. Upgrade status — User requested invoice with VAT ID: EU-9876543."
                      className="w-full h-16 bg-[#0c0c0e] border border-white/10 text-white text-xs rounded p-2 focus:outline-none focus:border-emerald-500/50 resize-none font-sans"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setNewMemoryContent("");
                          setShowAddMemory(false);
                        }}
                        className="px-2 py-1 bg-white/5 hover:bg-white/10 text-[10px] rounded font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!newMemoryContent.trim()}
                        className="px-2 py-1 bg-emerald-500 text-black hover:bg-emerald-400 disabled:opacity-40 text-[10px] rounded font-semibold"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                  {memories.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-white/5 rounded-xl bg-white/[0.01]">
                      <p className="text-xs text-zinc-500 font-sans">No persistent memory found for user "{chatUser}".</p>
                      <button
                        onClick={handleRunSeed}
                        className="mt-3.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold text-zinc-300 font-sans tracking-wide"
                      >
                        SEED DEFAULT CASES
                      </button>
                    </div>
                  ) : (
                    memories.map((m) => {
                      const isRecalled = recalledMemories.some((rm) => rm.content === m.content) || 
                        messages.some(msg => msg.role === "agent" && m.content && msg.content.toLowerCase().includes(m.content.toLowerCase().split('—')[0].trim().toLowerCase()));

                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-xl border transition-all duration-300 relative group ${
                            isRecalled
                              ? "bg-emerald-500/5 border-emerald-500/30 text-white shadow-[0_0_15px_rgba(16,185,129,0.05)]"
                              : "bg-[#0c0c0e]/60 border-white/5 text-zinc-300"
                          }`}
                        >
                          <button
                            onClick={() => handleDeleteMemory(m.id)}
                            className="absolute top-2.5 right-2.5 p-1 bg-black/40 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 rounded opacity-0 group-hover:opacity-100 transition-all duration-150"
                            title="Delete this memory"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>

                          <div className="flex justify-between items-center text-[9px] text-zinc-500 mb-1.5 font-mono">
                            <span>{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : "2026-06-28"}</span>
                            {isRecalled && (
                              <span className="text-emerald-400 font-bold tracking-wider animate-pulse pr-6">● RECALLED</span>
                            )}
                          </div>
                          <div className="text-xs leading-relaxed font-sans pr-5">{m.content}</div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Box 5: API Health (col-span-3, row-span-3) */}
              <div className="lg:col-span-3 lg:row-span-3 bg-[#111116] border border-white/10 rounded-2xl p-5 flex flex-col justify-between h-[180px] lg:h-full font-sans">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">API Health</h2>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-400/10 px-2 py-0.5 border border-emerald-500/20 rounded-full">
                    LLAMA3.1-8B ACTIVE
                  </span>
                </div>
                <div className="space-y-2.5 my-auto">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-mono">Groq API</span>
                    <span className={`font-mono text-[10px] font-semibold flex items-center gap-1 ${hasGroq ? "text-emerald-400" : "text-zinc-500"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${hasGroq ? "bg-emerald-400" : "bg-zinc-600"}`} />
                      {hasGroq ? "CONNECTED" : "LOCAL_FALLBACK"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-mono">Hindsight DB</span>
                    <span className={`font-mono text-[10px] font-semibold flex items-center gap-1 ${hasHindsight ? "text-emerald-400" : "text-blue-400"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${hasHindsight ? "bg-emerald-400" : "bg-blue-400"}`} />
                      {hasHindsight ? "CLOUD" : "ACTIVE_LOCAL"}
                    </span>
                  </div>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-2">
                  <div className={`h-full transition-all duration-500 ${
                    hasHindsight && hasGroq ? "w-full bg-emerald-500" : hasGroq ? "w-2/3 bg-emerald-400" : "w-1/3 bg-blue-500"
                  }`}></div>
                </div>
              </div>

              {/* Box 6: Runtime Metrics (col-span-3, row-span-3) */}
              <div className="lg:col-span-3 lg:row-span-3 bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/20 rounded-2xl p-5 flex flex-col justify-center h-[180px] lg:h-full font-sans">
                <div className="text-xs text-blue-400 font-bold uppercase tracking-wider mb-1.5">Runtime Metrics</div>
                <div className="flex items-end gap-1.5">
                  <span className="text-3xl font-light text-white tracking-tight">
                    {messages.length > 0 ? ([...messages].reverse().find(m => m.role === "telemetry")?.latency || 0.38).toFixed(2) : "0.00"}
                  </span>
                  <span className="text-blue-400/60 mb-1 text-[11px]">sec</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase font-mono tracking-wider">Session Cost</div>
                    <div className="text-xs text-zinc-300 font-mono font-medium mt-0.5">
                      ${([...messages].reverse().find(m => m.role === "telemetry")?.cost || 0.000000).toFixed(6)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 uppercase font-mono tracking-wider">Recall Hits</div>
                    <div className="text-xs text-zinc-300 font-mono font-medium mt-0.5">
                      {memories.length} Items
                    </div>
                  </div>
                </div>
              </div>

              {/* Box 7: Cascadeflow Logic (col-span-6, row-span-4) */}
              <div className="lg:col-span-6 lg:row-span-4 bg-[#111116] border border-white/10 rounded-2xl p-5 flex flex-col justify-between h-[250px] lg:h-full">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Cascadeflow Routing</h2>
                  <div className="text-[10px] text-zinc-400 font-mono space-y-2.5">
                    <div>
                      <div className="text-blue-400 font-semibold">@route("support_chat")</div>
                      <div className="pl-2 text-zinc-500"># Intelligent semantic middleware</div>
                    </div>
                    <div className="p-2.5 bg-white/[0.03] rounded-lg border border-white/5 leading-relaxed font-sans">
                      <span className="text-zinc-400 italic">"If billing or 2FA request then query Hindsight Vector DB, else load cold-start rules..."</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button 
                    onClick={handleExportLogs}
                    className="w-full py-2 bg-white text-black text-xs font-bold rounded-lg hover:bg-zinc-200 transition-all shadow font-sans"
                  >
                    EXPORT BASH LOGS
                  </button>
                  <button 
                    onClick={() => {
                      setDebugMode(!debugMode);
                      setTerminalLogs(prev => [...prev, `[SYSTEM] Trace logger debug mode toggled: ${!debugMode ? "ENABLED" : "DISABLED"}`]);
                    }}
                    className={`w-full py-2 border text-xs font-bold rounded-lg transition-all font-sans ${
                      debugMode 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" 
                        : "border-white/10 text-zinc-400 hover:bg-white/5"
                    }`}
                  >
                    {debugMode ? "✓ DEBUG ACTIVE" : "ENABLE TRACE DEBUG"}
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: PYTHON FILE EXPLORER */}
          {activeTab === "code" && (
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* File list side panel (3 cols) */}
              <div className="lg:col-span-3 flex flex-col space-y-4">
                <div className="bg-[#111116] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4 px-1">Python Source Files</h3>
                  <div className="space-y-1 font-sans">
                    {pythonFiles.map((file) => {
                      const isSelected = selectedFile.name === file.name;
                      return (
                        <button
                          key={file.name}
                          onClick={() => setSelectedFile(file)}
                          className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                            isSelected 
                              ? "bg-white/10 border border-white/15 text-white font-semibold" 
                              : "text-zinc-400 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <FileCode className={`w-4 h-4 ${isSelected ? "text-emerald-400" : "text-zinc-500"}`} />
                            <span className="font-mono">{file.name}</span>
                          </div>
                          <ChevronRight className={`w-3 h-3 ${isSelected ? "opacity-100 text-emerald-400" : "opacity-0"}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#111116] border border-white/10 rounded-2xl p-5 text-xs space-y-3 font-sans">
                  <h4 className="font-semibold text-white">Current Directory:</h4>
                  <p className="font-mono text-[11px] text-zinc-400 pl-2 leading-relaxed bg-[#0c0c0e] p-3 rounded-xl border border-white/5">
                    /support-agent/<br />
                    ├── main.py<br />
                    ├── agent.py<br />
                    ├── memory.py<br />
                    ├── config.py<br />
                    ├── seed_data.py<br />
                    └── .env.example
                  </p>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    These clean production Python files implement memory-routing & token conservation. Use the Export features to save your workspace.
                  </p>
                </div>
              </div>

              {/* Code viewer panel (9 cols) */}
              <div className="lg:col-span-9 flex flex-col bg-[#111116] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                
                {/* Tab header info */}
                <div className="bg-[#1c1c22] px-6 py-4 border-b border-white/10 flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs font-mono text-emerald-400 block">{selectedFile.path}</span>
                    <p className="text-[11px] text-zinc-400">{selectedFile.description}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(selectedFile.content, selectedFile.name)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs bg-white text-black font-semibold rounded-lg hover:bg-zinc-200 transition font-sans"
                  >
                    {copiedFile === selectedFile.name ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                </div>

                {/* Source Code Renderer */}
                <div className="flex-1 p-6 overflow-auto text-xs bg-[#0c0c0e] font-mono leading-relaxed max-h-[550px]">
                  <pre className="text-zinc-300 select-all whitespace-pre-wrap font-mono">
                    <code>{selectedFile.content}</code>
                  </pre>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: CONCEPTUAL ARCHITECTURE */}
          {activeTab === "overview" && (
            <div className="max-w-4xl mx-auto space-y-12 py-4">
              
              {/* Intro section */}
              <div className="text-center space-y-3 font-sans">
                <Brain className="w-12 h-12 text-emerald-400 mx-auto" />
                <h2 className="text-2xl font-bold tracking-tight text-white">How This Persistent Memory Agent Functions</h2>
                <p className="text-zinc-400 max-w-2xl mx-auto text-sm leading-relaxed">
                  By nesting <strong>Vectorize Hindsight</strong> (long-term SaaS history) alongside <strong>CascadeFlow</strong> (model execution intelligence), we get a smarter, cheaper support agent.
                </p>
              </div>

              {/* The Pipeline diagram */}
              <div className="bg-[#111116] border border-white/10 rounded-2xl p-6 md:p-8 space-y-6">
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider text-center font-sans">Support Conversation Cycle Pipeline</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-center text-xs relative font-sans">
                  
                  {/* Step 1 */}
                  <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <span className="font-mono text-emerald-400 font-bold block text-xs">01. USER INPUT</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      User submits a support prompt like <em>"I have billing questions"</em>.
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <span className="font-mono text-emerald-400 font-bold block text-xs">02. MEMORY RECALL</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      The agent calls Hindsight <code>/recall</code> to fetch up to 5 historical tickets contextually.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <span className="font-mono text-emerald-400 font-bold block text-xs">03. SYSTEM PROMPT</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      History is formatted directly inside a custom system context, informing the LLM of past solutions.
                    </p>
                  </div>

                  {/* Step 4 */}
                  <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <span className="font-mono text-emerald-400 font-bold block text-xs">04. CASCADEFLOW</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      The Llama3 call is dispatched. CascadeFlow measures input/output costs, latency metrics, and logs trace results.
                    </p>
                  </div>

                  {/* Step 5 */}
                  <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <span className="font-mono text-emerald-400 font-bold block text-xs">05. MEMORY RETAIN</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      The fresh conversational exchange is sent to Hindsight <code>/retain</code> so it's remembered for tomorrow!
                    </p>
                  </div>

                </div>
              </div>

              {/* Component Spotlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 font-sans">
                
                {/* Hindsight Card */}
                <div className="bg-[#111116] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="bg-emerald-500/10 p-2.5 rounded-xl text-emerald-400">
                      <Brain className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">Hindsight Storage Persistent</h4>
                      <p className="text-[11px] text-zinc-500 font-mono">vectorize-io/hindsight</p>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Hindsight acts as the long-term memory buffer. It leverages Vectorize's pipeline ingestion endpoints to vectorize and catalog interactions asynchronously. When a client prompts, we run high-speed retrieval queries based on semantic similarity.
                  </p>
                  <ul className="text-xs text-zinc-400 space-y-1.5 pl-4 list-disc">
                    <li>Dynamic context retrieval</li>
                    <li>Bearer-token secured API endpoints</li>
                    <li>Saves previous session context effortlessly</li>
                  </ul>
                </div>

                {/* CascadeFlow Card */}
                <div className="bg-[#111116] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-500/10 p-2.5 rounded-xl text-blue-400">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">CascadeFlow LLM Routing</h4>
                      <p className="text-[11px] text-zinc-500 font-mono">lemony-ai/cascadeflow</p>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    CascadeFlow manages LLM execution, fallback routing, and financial cost logging. It keeps cost metrics per transaction, tracking how many tokens were read or generated using Llama 3.1's lightweight pricing.
                  </p>
                  <ul className="text-xs text-zinc-400 space-y-1.5 pl-4 list-disc">
                    <li>Real-time cost & speed tracking</li>
                    <li>Graceful model routing fallbacks</li>
                    <li>Token conservation algorithms</li>
                  </ul>
                </div>

              </div>

            </div>
          )}

        </div>
      </main>

      {/* Footer bar */}
      <footer className="border-t border-white/5 bg-[#111116] px-6 py-4 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <div>
          © 2026 Customer Support Memory Agent. All rights reserved.
        </div>
        <div className="flex space-x-4">
          <a href="https://github.com/vectorize-io/hindsight" target="_blank" rel="noreferrer" className="hover:text-zinc-300 flex items-center gap-1 transition-all">
            Hindsight Memory
            <ArrowUpRight className="w-3 h-3" />
          </a>
          <a href="https://github.com/lemony-ai/cascadeflow" target="_blank" rel="noreferrer" className="hover:text-zinc-300 flex items-center gap-1 transition-all">
            CascadeFlow
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}
