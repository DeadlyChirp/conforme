import openai as oa
c = oa.OpenAI(api_key="x")
c.responses.create(model="gpt-5", input="Résume ce texte")  #@ llm
