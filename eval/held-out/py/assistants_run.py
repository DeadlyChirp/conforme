from openai import OpenAI
client = OpenAI()
thread = client.beta.threads.create()
run = client.beta.threads.runs.create_and_poll(thread_id=thread.id, assistant_id="asst")  #@ llm
