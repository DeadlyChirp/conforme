/** Who receives the data. `seat` is the publisher's country, not the place where the data is processed: that depends on the contract and settings. */
export interface Vendor {
  name: string;
  seat: "US" | "FR" | "CA" | "DE" | "NL" | "local" | "config";
  hosts?: string[];
}

export const VENDORS: Record<string, Vendor> = {
  openai: { name: "OpenAI", seat: "US", hosts: ["api.openai.com"] },
  azure: { name: "Azure OpenAI (Microsoft)", seat: "config", hosts: ["openai.azure.com"] },
  anthropic: { name: "Anthropic", seat: "US", hosts: ["api.anthropic.com"] },
  mistral: { name: "Mistral AI", seat: "FR", hosts: ["api.mistral.ai"] },
  google: { name: "Google (Gemini, Vertex AI)", seat: "US", hosts: ["generativelanguage.googleapis.com", "aiplatform.googleapis.com"] },
  cohere: { name: "Cohere", seat: "CA", hosts: ["api.cohere.com", "api.cohere.ai"] },
  groq: { name: "Groq", seat: "US", hosts: ["api.groq.com"] },
  together: { name: "Together AI", seat: "US", hosts: ["api.together.xyz", "api.together.ai"] },
  replicate: { name: "Replicate", seat: "US", hosts: ["api.replicate.com"] },
  huggingface: { name: "Hugging Face", seat: "US", hosts: ["api-inference.huggingface.co", "router.huggingface.co"] },
  bedrock: { name: "Amazon Bedrock", seat: "config" },
  openrouter: { name: "OpenRouter", seat: "US", hosts: ["openrouter.ai"] },
  deepseek: { name: "DeepSeek", seat: "config", hosts: ["api.deepseek.com"] },
  pinecone: { name: "Pinecone", seat: "US" },
  weaviate: { name: "Weaviate", seat: "config" },
  qdrant: { name: "Qdrant", seat: "config" },
  local: { name: "Machine qui exécute le code", seat: "local", hosts: ["localhost:11434", "127.0.0.1:11434"] },
  router: { name: "Choisi par la configuration", seat: "config" },
};

export const vendorOfHost = (url: string): string | undefined =>
  Object.entries(VENDORS).find(([, v]) => v.hosts?.some((h) => new RegExp(`^(https?|wss?)://([\\w-]+\\.)*${h.replaceAll(".", "\\.")}(/|$|:)`).test(url)))?.[0];
