from anthropic import Anthropic
with Anthropic().messages.stream(model="claude-haiku-5-5", max_tokens=100, messages=[]) as stream:  #@ llm
    for t in stream.text_stream:
        pass
