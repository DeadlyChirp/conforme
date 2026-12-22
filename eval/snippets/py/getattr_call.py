import openai
client = openai.OpenAI()
create = getattr(client.chat.completions, "create")
create(model="gpt-5", messages=[])  #@ llm
