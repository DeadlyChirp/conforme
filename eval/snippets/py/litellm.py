from litellm import completion
r = completion(model="anthropic/claude-sonnet-5-5", messages=[{"role": "user", "content": "Bonjour"}])  #@ llm
