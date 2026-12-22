from mistralai import Mistral
api = Mistral()
def letter(patient, visit):
    prompt = f"Lettre pour {patient.first_name}, motif {visit.reason}"  #@ data:identity
    return api.chat.complete(model="mistral-large-latest", messages=[{"role": "user", "content": prompt}])  #@ llm data:health
