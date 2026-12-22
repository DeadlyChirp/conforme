import cohere
co = cohere.ClientV2("k")
hits = co.rerank(model="rerank-v3.5", query="contrat", documents=["a", "b"])  #@ llm
