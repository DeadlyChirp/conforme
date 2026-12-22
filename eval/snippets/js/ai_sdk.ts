import { generateText, embed } from "ai";
import { openai } from "@ai-sdk/openai";
const { text } = await generateText({ model: openai("gpt-5"), prompt: "Bonjour" }); //@ llm
const { embedding } = await embed({ model: openai.embedding("text-embedding-3-small"), value: "chat" }); //@ embedding
