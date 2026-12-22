from sentence_transformers import SentenceTransformer, util
m = SentenceTransformer("all-MiniLM-L6-v2")
a = m.encode("chat")  #@ embedding
b = m.encode("chien")  #@ embedding
if util.cos_sim(a, b) > 0.5:  #@ decision
    print("proches")
