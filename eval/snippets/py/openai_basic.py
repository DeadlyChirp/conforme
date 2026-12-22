from openai import OpenAI
client = OpenAI()
r = client.chat.completions.create(model="gpt-5-mini", messages=[{"role": "user", "content": "Bonjour"}])  #@ llm
print(r.choices[0].message.content)  #@ log
