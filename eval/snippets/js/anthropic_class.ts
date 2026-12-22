import Anthropic from "@anthropic-ai/sdk";
export class Writer {
  private client = new Anthropic();
  async write(prompt: string) {
    return this.client.messages.create({ model: "claude-sonnet-5-5", max_tokens: 100, messages: [{ role: "user", content: prompt }] }); //@ llm
  }
}
