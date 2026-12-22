import OpenAI from "openai";

const client = new OpenAI();
export async function keep(candidate: { resume: string }): Promise<boolean> {
  const answer = await client.responses.create({
    model: "gpt-5-mini",
    input: `Note de 0 à 100 : ${candidate.resume}`,
  });
  return Number(answer.output_text) >= 70;
}
