import { z } from "zod";
export const Candidate = z.object({ name: z.string(), score: z.number() });
export const good = (c: z.infer<typeof Candidate>) => c.score > 50;
