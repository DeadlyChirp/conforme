import { pipeline } from "@huggingface/transformers";
const extract = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2"); //@ local-model
const v = await extract("chat");
