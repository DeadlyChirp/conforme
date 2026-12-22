import anthropic
client = anthropic.Anthropic()
m = client.messages.create(  #@ llm
    model="claude-sonnet-5-5", max_tokens=400,
    messages=[{"role": "user", "content": "Traduis"}],
)
