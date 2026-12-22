import chromadb
db = chromadb.Client()
col = db.get_or_create_collection("docs")
col.add(documents=["a"], ids=["1"])  #@ vector-store
