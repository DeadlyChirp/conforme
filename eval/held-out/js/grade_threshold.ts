import { generateObject } from "ai";
import { z } from "zod";
export async function passes(essay: string) {
  const { object } = await generateObject({ model: "openai/gpt-5", schema: z.object({ mark: z.number() }), prompt: `Note cette copie : ${essay}` }); //@ llm data:learner
  return object.mark >= 10; //@ decision
}
