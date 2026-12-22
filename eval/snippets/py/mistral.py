from mistralai import Mistral
client = Mistral(api_key="k")
out = client.chat.complete(model="mistral-small-latest", messages=[{"role": "user", "content": "Bonjour"}])  #@ llm
vec = client.embeddings.create(model="mistral-embed", inputs=["un texte"])  #@ embedding
