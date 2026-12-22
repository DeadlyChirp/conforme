import Anthropic from "@anthropic-ai/sdk";
const anthropic = new Anthropic();
export async function reply(customerMessage: string) {
  const m = await anthropic.messages.create({ model: "claude-haiku-5-5", max_tokens: 300, messages: [{ role: "user", content: customerMessage }] }); //@ llm data:customer
  logger.info({ customerMessage }); //@ log
  return <p>{m.content[0].type === "text" ? m.content[0].text : ""}</p>;
}
