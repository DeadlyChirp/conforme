import requests
BASE = "https://api.mistral.ai"
r = requests.post(f"{BASE}/v1/chat/completions", json={"model": "mistral-small-latest", "messages": []})  #@ endpoint
