import OpenAI from "openai";
const client = new OpenAI();
async function rate(candidate: { cv: string }) {
  const r = await client.responses.create({ model: "gpt-5", input: candidate.cv }); //@ llm data:candidate
  return Number(r.output_text);
}
const scored: { c: string; score: number }[] = [];
for (const c of list) scored.push({ c: c.name, score: await rate(c) });
export const kept = scored.filter((s) => s.score >= 70); //@ decision
