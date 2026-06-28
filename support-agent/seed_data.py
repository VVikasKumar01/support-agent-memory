import sys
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
    print("\n" + "="*50)
    print("🚀 Seeding Support Agent Hindsight History...")
    print("="*50)
    
    user_id = "demo_user"
    
    # Check if API keys are set up
    has_keys = validate_config()
    
    if not has_keys:
        print("\nℹ️  Running in Mock / Simulation Mode:")
        print("Since Hindsight API keys are not configured, we'll simulate this step.")
        print("During live chat sessions, the agent will gracefully utilize high-fidelity")
        print("pre-loaded memory context to match the demo story automatically!")
        print("\n[Mock Seed: Successfully stored 3 memory elements for 'demo_user'] ✅")
        print("="*50 + "\n")
        return

    print(f"\nContacting Hindsight Cloud API for user: '{user_id}'...")
    success_count = 0
    
    for idx, memory in enumerate(SEED_MEMORIES, 1):
        print(f"  [{idx}/3] Retaining memory chunk: \"{memory[:50]}...\"")
        success = retain(user_id, memory)
        if success:
            success_count += 1
            print("       -> Stored successfully! ✅")
        else:
            print("       -> Failed to store. ❌")
            
    print("\n" + "="*50)
    if success_count == len(SEED_MEMORIES):
        print(f"🎉 Seeding Complete! Stored {success_count} entries in Hindsight.")
        print("You are now ready to run 'python main.py' and start the demo.")
    else:
        print(f"⚠️  Seeding finished with errors. Stored {success_count}/{len(SEED_MEMORIES)} entries.")
        print("Please check your Hindsight Dashboard & API parameters.")
    print("="*50 + "\n")

if __name__ == "__main__":
    seed_demo_data()
