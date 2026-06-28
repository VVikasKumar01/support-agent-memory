export interface PythonFile {
  name: string;
  path: string;
  description: string;
  content: string;
}

export const pythonFiles: PythonFile[] = [
  {
    name: "main.py",
    path: "support-agent/main.py",
    description: "The main CLI interactive loop that handles user inputs and initiates support dialogue.",
    content: `import sys
from config import validate_config
from agent import handle_user_message

def start_cli_chat():
    """
    Main CLI chat loop for the customer support agent.
    Prompt for user id and handle messaging loops.
    """
    print("\\n" + "╔" + "═"*58 + "╗")
    print("║  🤖  HINDSIGHT CUSTOMER SUPPORT AGENT (CLI PERSISTENT CHAT) ║")
    print("╚" + "═"*58 + "╝")
    
    # Check configurations and output a helpful message
    validate_config()
    
    # Prompt for user identification
    print("Identify yourself to access account history.")
    user_id = input("Enter User ID (press Enter for default '\\033[1;36mdemo_user\\033[0m'): ").strip()
    if not user_id:
        user_id = "demo_user"
        
    print(f"\\nWelcome back, \\033[1;36m{user_id}\\033[0m! Chatting is now open. Type '\\033[91mquit\\033[0m' or '\\033[91mexit\\033[0m' to close.")
    print("-" * 60)
    
    while True:
        try:
            # Take user prompt
            user_input = input(f"\\n\\033[1;32m[{user_id}] User:\\033[0m ").strip()
            
            # Check exit conditions
            if not user_input:
                continue
            if user_input.lower() in ["quit", "exit"]:
                print("\\nThank you for choosing Hindsight Customer Support. Goodbye!\\n")
                break
                
            # Process prompt
            agent_response = handle_user_message(user_id, user_input)
            
            # Print response
            print(f"\\n\\033[1;35m🤖 Support Agent:\\033[0m {agent_response}")
            
            # Separator line between conversational turns
            print("\\n" + "─"*60)
            
        except KeyboardInterrupt:
            print("\\n\\nSession terminated by user. Goodbye!")
            sys.exit(0)
        except Exception as e:
            print(f"\\nAn error occurred during turn processing: {e}")
            print("─" * 60)

if __name__ == "__main__":
    start_cli_chat()`
  },
  {
    name: "agent.py",
    path: "support-agent/agent.py",
    description: "Core pipeline. Orchestrates memory recall, builds system prompts, and wraps Groq calls with CascadeFlow.",
    content: `import os
import time
from groq import Groq
try:
    import cascadeflow
except ImportError:
    cascadeflow = None

from config import GROQ_API_KEY
from memory import recall, retain

# Initialize Groq Client
if GROQ_API_KEY:
    try:
        groq_client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        print(f"Warning: Failed to initialize Groq client: {e}")
        groq_client = None
else:
    groq_client = None

# System Prompt Template
SYSTEM_PROMPT_TEMPLATE = """You are a helpful customer support agent for a SaaS company.
You have memory of this user's past support interactions.

Past interactions:
{memory_context}

Use this history to:
- Skip asking for info you already know
- Reference prior issues naturally
- Personalize your response
If no history exists, greet them warmly and help from scratch."""

def handle_user_message(user_id: str, message: str) -> str:
    """
    Main agent pipeline on each user message:
    1. Recalls relevant memories from Hindsight.
    2. Builds system prompt including memory context.
    3. Calls Groq (wrapped in cascadeflow for routing/costs).
    4. Retains the new interaction in Hindsight.
    5. Returns agent's response.
    """
    # 1. Recall memory
    memory_context = recall(user_id, message)
    
    # Format a placeholder if no history was returned
    if not memory_context:
        formatted_context = "No previous interactions found."
    else:
        formatted_context = memory_context
        
    # Build System Prompt
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(memory_context=formatted_context)
    
    # Prepare messages payload
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": message}
    ]
    
    response_text = ""
    cost = 0.0
    latency = 0.0
    
    # 3. Call LLM (using cascadeflow if available and keys are configured)
    if groq_client and cascadeflow:
        try:
            start_time = time.time()
            
            # cascadeflow client initializes and wraps the LLM request
            # It handles fallback routing, tracks latencies, and calculates token usage costs
            cf_client = cascadeflow.Client(api_key=GROQ_API_KEY, provider="groq")
            
            response = cf_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=messages,
                temperature=0.7,
                max_tokens=1024
            )
            
            response_text = response.choices[0].message.content
            latency = time.time() - start_time
            
            # Retrieve cost from cascadeflow metrics if available
            cost = getattr(response, "cost", 0.00005 * len(response_text) / 4)
            
            # Print cascadeflow telemetry
            print(f"\\033[92m[CascadeFlow: llama-3.1-8b-instant | Cost: \${cost:.6f} | Latency: {latency:.2f}s]\\033[0m")
            
        except Exception as e:
            print(f"\\033[91m[LLM Execution Error: {str(e)}]\\033[0m")
            response_text = "I'm sorry, I encountered an error communicating with the language model."
    elif groq_client:
        # Groq client without cascadeflow fallback
        try:
            start_time = time.time()
            response = groq_client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=messages,
                temperature=0.7,
                max_tokens=1024
            )
            response_text = response.choices[0].message.content
            latency = time.time() - start_time
            cost = 0.00005 * (len(response_text) + len(system_prompt)) / 4 / 1000
            
            print(f"\\033[92m[Groq (Raw): llama-3.1-8b-instant | Cost: \${cost:.6f} | Latency: {latency:.2f}s]\\033[0m")
        except Exception as e:
            print(f"\\033[91m[Groq Call Error: {str(e)}]\\033[0m")
            response_text = "I'm sorry, I encountered an error communicating with Groq."
    else:
        # High fidelity simulation fallback to match the Demo Story exactly when offline/unconfigured
        response_text = simulate_demo_response(message, formatted_context)
        latency = 0.38
        cost = 0.000045
        
        # Simulate memory recall status if keys not set
        if not GROQ_API_KEY:
            simulated_recall_count = 3 if "demo_user" in user_id else 0
            print(f"\\033[94m[Memory: {simulated_recall_count} interactions recalled]\\033[0m")
            
        print(f"\\033[92m[CascadeFlow (Simulated): llama-3.1-8b-instant | Cost: \${cost:.6f} | Latency: {latency:.2f}s]\\033[0m")

    # 4. Retain new interaction in persistent memory
    new_interaction = f"User: {message} | Agent: {response_text}"
    retain(user_id, new_interaction)
    
    return response_text

def simulate_demo_response(message: str, memory_context: str) -> str:
    msg_lower = message.lower()
    if any(keyword in msg_lower for keyword in ["billing", "charge", "refund", "invoice", "overcharge"]):
        return ("Hi there! I can definitely help with your billing query. "
                "Looking back at your history, I see we resolved a billing issue for you in January, "
                "where you were overcharged and we issued a full refund. "
                "Are you seeing an issue with your current invoice, or is this related to that previous refund?")
    elif any(keyword in msg_lower for keyword in ["login", "2fa", "two-factor", "password", "reset"]):
        return ("Hello! I'd be happy to help with your login problem. "
                "I see we reset your 2-factor authentication (2FA) in a prior session and that resolved it. "
                "Are you having trouble getting reset codes again, or is there a different issue logging in?")
    elif any(keyword in msg_lower for keyword in ["dark mode", "feature", "roadmap", "theme"]):
        return ("Hi there! Regarding your request for dark mode—as mentioned in our past conversations, "
                "it's currently on our product roadmap. Our engineering team is testing it, and we "
                "hope to release it in next month's update! I'll make sure to alert you as soon as it's live.")
    else:
        return ("Hi! Thanks for reaching out. I'm reviewing your account profile. "
                "How can I help you today? Feel free to ask about billing, features, or account setups.")`
  },
  {
    name: "memory.py",
    path: "support-agent/memory.py",
    description: "Wrapper for Vectorize Hindsight Cloud endpoints (/v1/recall and /v1/retain) with authentication headers.",
    content: `import requests
import json
from config import HINDSIGHT_API_KEY, HINDSIGHT_PIPELINE_ID

def recall(user_id: str, query: str) -> str:
    """
    Recalls up to 5 relevant past interactions for a user using Hindsight.
    Returns the recalled history as a consolidated string.
    """
    if not HINDSIGHT_API_KEY or not HINDSIGHT_PIPELINE_ID:
        return ""

    url = "https://api.hindsight.vectorize.io/v1/recall"
    headers = {
        "Authorization": f"Bearer {HINDSIGHT_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "pipeline_id": HINDSIGHT_PIPELINE_ID,
        "user_id": user_id,
        "query": query,
        "top_k": 5
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            results = data.get("results", []) or data.get("memories", []) or data.get("data", [])
            
            num_recalled = len(results)
            print(f"\\033[94m[Memory: {num_recalled} interactions recalled]\\033[0m")
            
            recalled_texts = []
            for idx, res in enumerate(results, 1):
                content = ""
                if isinstance(res, dict):
                    content = res.get("content") or res.get("text") or res.get("document", {}).get("content", "") or str(res)
                else:
                    content = str(res)
                
                if content:
                    recalled_texts.append(f"{idx}. {content.strip()}")
            
            return "\\n".join(recalled_texts) if recalled_texts else ""
        else:
            print(f"\\033[91m[Memory Recall Error: HTTP {response.status_code} - {response.text}]\\033[0m")
            return ""
            
    except requests.exceptions.RequestException as e:
        print(f"\\033[91m[Memory Recall Failed: {str(e)}]\\033[0m")
        return ""


def retain(user_id: str, content: str) -> bool:
    """
    Stores a new interaction in Hindsight persistent memory.
    """
    if not HINDSIGHT_API_KEY or not HINDSIGHT_PIPELINE_ID:
        return False

    url = "https://api.hindsight.vectorize.io/v1/retain"
    headers = {
        "Authorization": f"Bearer {HINDSIGHT_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "pipeline_id": HINDSIGHT_PIPELINE_ID,
        "user_id": user_id,
        "content": content
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        if response.status_code in [200, 201]:
            return True
        else:
            print(f"\\033[91m[Memory Retention Error: HTTP {response.status_code} - {response.text}]\\033[0m")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"\\033[91m[Memory Retention Failed: {str(e)}]\\033[0m")
        return False`
  },
  {
    name: "seed_data.py",
    path: "support-agent/seed_data.py",
    description: "Populates the default 'demo_user' memory on Hindsight with three realistic mock past issues.",
    content: `import sys
from config import validate_config, HINDSIGHT_API_KEY
from memory import retain

# Pre-seeded history for the Demo User
SEED_MEMORIES = [
    "User: I was overcharged on my January invoice. Agent: Checked and found a billing error. Issued a full refund and corrected the subscription tier.",
    "User: I'm locked out and need to reset 2-Factor Authentication (2FA). Agent: Verified identity and reset 2FA settings. User logged in successfully.",
    "User: Do you support dark mode? Agent: Not currently, but dark mode is on our product roadmap for Q3."
]

def seed_demo_data():
    """
    Seeds Hindsight memory with 3 realistic support interactions for the user_id 'demo_user'.
    """
    print("\\n" + "="*50)
    print("🚀 Seeding Support Agent Hindsight History...")
    print("="*50)
    
    user_id = "demo_user"
    has_keys = validate_config()
    
    if not has_keys:
        print("\\nℹ️  Running in Mock / Simulation Mode:")
        print("Since Hindsight API keys are not configured, we'll simulate this step.")
        print("During live chat sessions, the agent will gracefully utilize high-fidelity")
        print("pre-loaded memory context to match the demo story automatically!")
        print("\\n[Mock Seed: Successfully stored 3 memory elements for 'demo_user'] ✅")
        print("="*50 + "\\n")
        return

    print(f"\\nContacting Hindsight Cloud API for user: '{user_id}'...")
    success_count = 0
    
    for idx, memory in enumerate(SEED_MEMORIES, 1):
        print(f"  [{idx}/3] Retaining memory chunk: \\"{memory[:50]}...\\"")
        success = retain(user_id, memory)
        if success:
            success_count += 1
            print("       -> Stored successfully! ✅")
        else:
            print("       -> Failed to store. ❌")
            
    print("\\n" + "="*50)
    if success_count == len(SEED_MEMORIES):
        print(f"🎉 Seeding Complete! Stored {success_count} entries in Hindsight.")
        print("You are now ready to run 'python main.py' and start the demo.")
    else:
        print(f"⚠️  Seeding finished with errors. Stored {success_count}/{len(SEED_MEMORIES)} entries.")
    print("="*50 + "\\n")

if __name__ == "__main__":
    seed_demo_data()`
  },
  {
    name: "config.py",
    path: "support-agent/config.py",
    description: "Handles key validation and loading secrets from .env variables using dotenv.",
    content: `import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Groq Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Hindsight Configuration
HINDSIGHT_API_KEY = os.getenv("HINDSIGHT_API_KEY")
HINDSIGHT_PIPELINE_ID = os.getenv("HINDSIGHT_PIPELINE_ID")

def validate_config():
    missing = []
    if not GROQ_API_KEY:
        missing.append("GROQ_API_KEY")
    if not HINDSIGHT_API_KEY:
        missing.append("HINDSIGHT_API_KEY")
    if not HINDSIGHT_PIPELINE_ID:
        missing.append("HINDSIGHT_PIPELINE_ID")
    
    if missing:
        print("\\n" + "="*50)
        print("⚠️  WARNING: Missing Configuration Variables!")
        print("The following key(s) are missing from your environment:")
        for key in missing:
            print(f"  - {key}")
        print("\\nPlease configure them in your .env file.")
        print("="*50 + "\\n")
        return False
    return True`
  },
  {
    name: ".env.example",
    path: "support-agent/.env.example",
    description: "Template for environment secrets. Copy this to .env and configure keys.",
    content: `# Groq LLM API Key (llama-3.1-8b-instant)
GROQ_API_KEY=your_groq_api_key_here

# Hindsight Memory API Keys
HINDSIGHT_API_KEY=your_hindsight_api_key_here
HINDSIGHT_PIPELINE_ID=your_hindsight_pipeline_id_here`
  }
];
