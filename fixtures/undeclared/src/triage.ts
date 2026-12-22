import OpenAI from "openai";
import type { Candidate } from "./people.ts";
const client = new OpenAI();
export async function keep(candidate: Candidate) {
  const answer = await client.responses.create({
    model: "gpt-5-mini",
    input: `Note de 0 à 100 : ${candidate.resume}`,
  });
  return Number(answer.output_text) >= 70;
}
