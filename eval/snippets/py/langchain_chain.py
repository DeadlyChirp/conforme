from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_anthropic import ChatAnthropic
prompt = ChatPromptTemplate.from_template("Résume : {text}")
chain = prompt | ChatAnthropic(model="claude-sonnet-5-5") | StrOutputParser()
chain.invoke({"text": "..."})  #@ llm
