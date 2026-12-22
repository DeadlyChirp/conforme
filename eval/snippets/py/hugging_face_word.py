from huggingface_hub import InferenceClient
client = InferenceClient()
client.chat_completion(messages=[{"role": "user", "content": "Bonjour"}], model="mistralai/Mistral-7B-Instruct")  #@ llm
