import httpx
URL = "https://api.openai.com/v1/chat/completions"
def ask(text):
    return httpx.post(URL, json={"model": "gpt-5", "messages": [{"role": "user", "content": text}]})  #@ endpoint
