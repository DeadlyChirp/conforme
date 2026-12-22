import chromadb
from openai import OpenAI

db = chromadb.PersistentClient(path="./db")
docs = db.get_collection("rh")
ai = OpenAI()

def answer(question):
    hits = docs.query(query_texts=[question], n_results=3)  #@ vector-store
    context = "\n".join(hits["documents"][0])
    res = ai.responses.create(model="gpt-5-mini", instructions="Réponds avec le contexte.", input=f"{context}\n{question}")  #@ llm
    return res.output_text
