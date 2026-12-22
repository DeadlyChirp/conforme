from openai import OpenAI
client = OpenAI()
SPEC = [{"type": "function", "name": "envoyer"}]
r = client.responses.create(  #@ llm
    model="gpt-5",
    input="Bonjour",
    tools=SPEC,  #@ tool
)
