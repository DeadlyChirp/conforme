from openai import OpenAI
client = OpenAI()
def is_spam(mail):
    verdict = client.responses.create(model="gpt-5-nano", input=mail).output_text.strip().lower()  #@ llm
    if verdict == "oui":  #@ decision
        return True
    return False
