from langchain_core.prompts import ChatPromptTemplate
prompt = ChatPromptTemplate.from_template("Résume : {text}")
print(prompt.invoke({"text": "..."}))
