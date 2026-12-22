const { OpenAI } = require("openai");
const openai = new OpenAI({ apiKey: process.env.KEY });
module.exports = (q) => openai.responses.create({ model: "gpt-5", input: q }); //@ llm
