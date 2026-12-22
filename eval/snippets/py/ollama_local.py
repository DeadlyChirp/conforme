import ollama
r = ollama.chat(model="mistral", messages=[{"role": "user", "content": "Bonjour"}])  #@ llm
