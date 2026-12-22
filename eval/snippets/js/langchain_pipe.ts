import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
const chain = ChatPromptTemplate.fromTemplate("Résume {t}").pipe(new ChatOpenAI({ model: "gpt-5" }));
await chain.invoke({ t: "..." }); //@ llm
