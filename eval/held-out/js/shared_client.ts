import { openai } from "@/lib/openai";
export const embedAll = (texts: string[]) => openai.embeddings.create({ model: "text-embedding-3-small", input: texts }); //@ embedding
