from transformers import pipeline
clf = pipeline("sentiment-analysis")  #@ local-model
res = clf("Quel bon film")
if res[0]["score"] > 0.9:  #@ decision
    print("ok")
