import sys
from config import validate_config
from agent import handle_user_message

def start_cli_chat():
    """
    Main CLI chat loop for the customer support agent.
    Prompt for user id and handle messaging loops.
    """
    print("\n" + "╔" + "═"*58 + "╗")
    print("║  🤖  HINDSIGHT CUSTOMER SUPPORT AGENT (CLI PERSISTENT CHAT) ║")
    print("╚" + "═"*58 + "╝")
    
    # Check configurations and output a helpful message
    validate_config()
    
    # Prompt for user identification
    print("Identify yourself to access account history.")
    user_id = input("Enter User ID (press Enter for default '\033[1;36mdemo_user\033[0m'): ").strip()
    if not user_id:
        user_id = "demo_user"
        
    print(f"\nWelcome back, \033[1;36m{user_id}\033[0m! Chatting is now open. Type '\033[91mquit\033[0m' or '\033[91mexit\033[0m' to close.")
    print("-" * 60)
    
    while True:
        try:
            # Take user prompt
            user_input = input(f"\n\033[1;32m[{user_id}] User:\033[0m ").strip()
            
            # Check exit conditions
            if not user_input:
                continue
            if user_input.lower() in ["quit", "exit"]:
                print("\nThank you for choosing Hindsight Customer Support. Goodbye!\n")
                break
                
            # Process prompt
            agent_response = handle_user_message(user_id, user_input)
            
            # Print response
            print(f"\n\033[1;35m🤖 Support Agent:\033[0m {agent_response}")
            
            # Separator line between conversational turns
            print("\n" + "─"*60)
            
        except KeyboardInterrupt:
            print("\n\nSession terminated by user. Goodbye!")
            sys.exit(0)
        except Exception as e:
            print(f"\nAn error occurred during turn processing: {e}")
            print("─" * 60)

if __name__ == "__main__":
    start_cli_chat()
