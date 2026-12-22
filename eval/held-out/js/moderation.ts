import OpenAI from "openai";
const openai = new OpenAI();
export async function ok(text: string) {
  const { results } = await openai.moderations.create({ input: text }); //@ llm
  return !results[0].flagged;
}
