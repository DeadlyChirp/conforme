const axios = require("axios");
app.post("/ask", async (req, res) => {
  const out = await axios.post("https://api.mistral.ai/v1/chat/completions", { model: "mistral-small-latest", messages: req.body.messages }); //@ endpoint
  res.json(out.data);
});
