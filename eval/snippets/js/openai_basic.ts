import OpenAI from "openai";
const client = new OpenAI();
const r = await client.chat.completions.create({ model: "gpt-5-mini", messages: [{ role: "user", content: "Bonjour" }] }); //@ llm
