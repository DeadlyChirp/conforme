import cohere
co = cohere.Client()
scores = {}
for a in applicants:
    out = co.chat(message=f"Note ce profil : {a.profile}")  #@ llm data:candidate
    scores[a.id] = int(out.text)
best = max(scores, key=scores.get)  #@ decision
