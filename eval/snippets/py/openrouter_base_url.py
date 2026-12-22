from openai import OpenAI
client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key="k")
client.chat.completions.create(model="mistralai/mistral-small", messages=[])  #@ llm
