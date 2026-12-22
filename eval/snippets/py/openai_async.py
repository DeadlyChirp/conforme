from openai import AsyncOpenAI
class Bot:
    def __init__(self):
        self.client = AsyncOpenAI()
    async def say(self, text):
        return await self.client.chat.completions.create(model="gpt-5", messages=[{"role": "user", "content": text}])  #@ llm
