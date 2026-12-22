import ollama from "ollama";
const stream = await ollama.generate({ model: "mistral", prompt: "Bonjour", stream: true }); //@ llm
for await (const part of stream) console.log(part.response); //@ log
