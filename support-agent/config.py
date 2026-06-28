import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Groq Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Hindsight Configuration
HINDSIGHT_API_KEY = os.getenv("HINDSIGHT_API_KEY")
HINDSIGHT_PIPELINE_ID = os.getenv("HINDSIGHT_PIPELINE_ID")

def validate_config():
    """
    Validates that the required environment variables are set.
    """
    missing = []
    if not GROQ_API_KEY:
        missing.append("GROQ_API_KEY")
    if not HINDSIGHT_API_KEY:
        missing.append("HINDSIGHT_API_KEY")
    if not HINDSIGHT_PIPELINE_ID:
        missing.append("HINDSIGHT_PIPELINE_ID")
    
    if missing:
        print("\n" + "="*50)
        print("⚠️  WARNING: Missing Configuration Variables!")
        print("The following key(s) are missing from your environment:")
        for key in missing:
            print(f"  - {key}")
        print("\nPlease configure them in your .env file in the support-agent directory.")
        print("="*50 + "\n")
        return False
    return True
