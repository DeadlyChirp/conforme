export const PROMPT = "Tu es un recruteur. Trie ces CV avec OpenAI.";
export const send = (mailer: { send(x: string): void }) => mailer.send(PROMPT);
