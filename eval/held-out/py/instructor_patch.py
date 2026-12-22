import instructor
from openai import OpenAI
from pydantic import BaseModel

class Person(BaseModel):
    name: str

client = instructor.from_openai(OpenAI())
client.chat.completions.create(model="gpt-5", response_model=Person, messages=[])  #@ llm
