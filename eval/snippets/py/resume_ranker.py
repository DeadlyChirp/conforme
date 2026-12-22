from openai import OpenAI
client = OpenAI()
PROMPT = "Note de 0 à 100 l'adéquation de ce candidat au poste."  #@ data:candidate
def score(resume_text):
    r = client.chat.completions.create(model="gpt-5", messages=[  #@ llm
        {"role": "system", "content": PROMPT}, {"role": "user", "content": resume_text}])
    return int(r.choices[0].message.content)
def rank(resumes):
    return sorted(resumes, key=score, reverse=True)  #@ decision
