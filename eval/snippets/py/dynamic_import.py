import importlib
mod = importlib.import_module("openai")
client = mod.OpenAI()
client.chat.completions.create(model="gpt-5", messages=[])  #@ llm
