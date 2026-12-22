from transformers import pipeline
THRESHOLD = 0.8
detect = pipeline("text-classification", model="unitary/toxic-bert")  #@ local-model
def allowed(message):
    top = detect(message)[0]
    return top["score"] < THRESHOLD  #@ decision
