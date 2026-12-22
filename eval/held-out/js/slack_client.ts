import { WebClient } from "@slack/web-api";
const slack = new WebClient(process.env.TOKEN);
await slack.chat.postMessage({ channel: "ia", text: "openai" });
