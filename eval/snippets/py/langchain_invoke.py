from langchain_openai import ChatOpenAI
llm = ChatOpenAI(model="gpt-5-mini")
print(llm.invoke("Bonjour").content)  #@ llm log
