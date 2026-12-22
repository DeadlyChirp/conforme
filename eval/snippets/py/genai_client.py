from google import genai
client = genai.Client()
r = client.models.generate_content(model="gemini-2.5-pro", contents="Bonjour")  #@ llm
