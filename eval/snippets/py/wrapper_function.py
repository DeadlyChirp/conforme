from openai import OpenAI
def get_client():
    return OpenAI(timeout=20)
def ask(q):
    return get_client().chat.completions.create(model="gpt-5", messages=[{"role": "user", "content": q}])  #@ llm
