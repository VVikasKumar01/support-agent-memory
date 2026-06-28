import requests
import json
from config import HINDSIGHT_API_KEY, HINDSIGHT_PIPELINE_ID

def recall(user_id: str, query: str) -> str:
    """
    Recalls up to 5 relevant past interactions for a user using Hindsight.
    Returns the recalled history as a consolidated string.
    """
    if not HINDSIGHT_API_KEY or not HINDSIGHT_PIPELINE_ID:
        # Graceful fallback/warning for demo without API keys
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
            # Hindsight usually returns a list of results in a key like 'results' or 'memories'
            results = data.get("results", []) or data.get("memories", []) or data.get("data", [])
            
            # Print status line
            num_recalled = len(results)
            print(f"\033[94m[Memory: {num_recalled} interactions recalled]\033[0m")
            
            # Format results into a single context string
            recalled_texts = []
            for idx, res in enumerate(results, 1):
                # Safely extract text content from Hindsight response items
                content = ""
                if isinstance(res, dict):
                    content = res.get("content") or res.get("text") or res.get("document", {}).get("content", "") or str(res)
                else:
                    content = str(res)
                
                if content:
                    recalled_texts.append(f"{idx}. {content.strip()}")
            
            return "\n".join(recalled_texts) if recalled_texts else ""
        else:
            print(f"\033[91m[Memory Recall Error: HTTP {response.status_code} - {response.text}]\033[0m")
            return ""
            
    except requests.exceptions.RequestException as e:
        print(f"\033[91m[Memory Recall Failed: {str(e)}]\033[0m")
        return ""


def retain(user_id: str, content: str) -> bool:
    """
    Stores a new interaction in Hindsight persistent memory.
    """
    if not HINDSIGHT_API_KEY or not HINDSIGHT_PIPELINE_ID:
        # Graceful return for mock/keys-not-set mode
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
            print(f"\033[91m[Memory Retention Error: HTTP {response.status_code} - {response.text}]\033[0m")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"\033[91m[Memory Retention Failed: {str(e)}]\033[0m")
        return False
