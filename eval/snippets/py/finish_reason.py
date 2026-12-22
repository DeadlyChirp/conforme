from openai import OpenAI
client = OpenAI()
r = client.chat.completions.create(model="gpt-5", messages=[])  #@ llm
if r.choices[0].finish_reason == "length":
    raise RuntimeError("trop long")
