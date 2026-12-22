import { tool, streamText } from "ai";
const envoyer = tool({ description: "Envoie un message", execute: async () => "ok" }); //@ tool
streamText({ model: "openai/gpt-5", prompt: "Bonjour", tools: { envoyer } }); //@ llm tool
