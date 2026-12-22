import type { Logger } from "./log";
import OpenAI from "openai";
export class Service {
  constructor(private readonly ai: OpenAI, private log: Logger) {}
  run(text: string) {
    return this.ai.embeddings.create({ model: "text-embedding-3-small", input: text }); //@ embedding
  }
}
