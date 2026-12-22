import os
from openai import AzureOpenAI

client = AzureOpenAI(azure_endpoint=os.environ["AZURE_ENDPOINT"], api_version="2025-01-01")

def summarise(note: str) -> str:
    completion = client.chat.completions.create(  #@ llm
        model="gpt-5",
        messages=[{"role": "user", "content": f"Résume : {note}"}],
        temperature=0,
    )
    return completion.choices[0].message.content
