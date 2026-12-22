import requests
r = requests.post("https://api.example.org/v1/chat/completions", json={"text": "openai"})
print(r.status_code)
