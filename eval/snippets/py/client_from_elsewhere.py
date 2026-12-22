from .clients import llm
def ask(q):
    return llm.chat.completions.create(model="gpt-5", messages=[{"role": "user", "content": q}])  #@ llm
