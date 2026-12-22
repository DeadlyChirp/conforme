from abc import ABC, abstractmethod
import anthropic

class Model(ABC):
    @abstractmethod
    def generate(self, prompt): ...

class Claude(Model):
    def __init__(self, key):
        self._api = anthropic.Anthropic(api_key=key)

    def generate(self, prompt):
        return self._api.messages.create(model="claude-sonnet-5-5", max_tokens=1000, messages=[{"role": "user", "content": prompt}])  #@ llm
