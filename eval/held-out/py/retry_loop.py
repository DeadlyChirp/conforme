import time
from anthropic import Anthropic, RateLimitError
client = Anthropic()
def call(prompt, tries=3):
    for i in range(tries):
        try:
            return client.messages.create(model="claude-haiku-5-5", max_tokens=50, messages=[{"role": "user", "content": prompt}])  #@ llm
        except RateLimitError:
            if i > 1:
                raise
            time.sleep(2 ** i)
