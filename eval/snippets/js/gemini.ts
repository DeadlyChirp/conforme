import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({});
const r = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: "Bonjour" }); //@ llm
console.log(r.text); //@ log
