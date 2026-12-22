from openai import OpenAI
def ask(client: OpenAI, q: str):
    return client.responses.create(model="gpt-5", input=q)  #@ llm
