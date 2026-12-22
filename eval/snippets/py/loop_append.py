from openai import OpenAI
client = OpenAI()
results = []
for ticket in tickets:
    r = client.responses.create(model="gpt-5", input=ticket.body)  #@ llm data:customer
    results.append((ticket.id, float(r.output_text)))
results.sort(key=lambda x: x[1])  #@ decision
