from anthropic import Anthropic

client = Anthropic()


def answer(customer_message: str) -> str:
    reply = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=400,
        messages=[{"role": "user", "content": customer_message}],
    )
    return reply.content[0].text
