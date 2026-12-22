export async function ask(q: string) {
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI();
  return client.responses.create({ model: "gpt-5", input: q }); //@ llm
}
