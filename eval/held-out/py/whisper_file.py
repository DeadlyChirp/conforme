from openai import OpenAI
with open("call.wav", "rb") as f:
    text = OpenAI().audio.transcriptions.create(model="whisper-1", file=f).text  #@ llm
