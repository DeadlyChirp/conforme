from openai import OpenAI
clients = {"openai": OpenAI()}
clients["openai"].chat.completions.create(model="gpt-5", messages=[])  #@ llm
