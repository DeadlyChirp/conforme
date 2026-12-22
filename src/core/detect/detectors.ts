import type { Bi, Confidence, Kind } from "../types.ts";

/**
 * Detectors are data. A call is written « module:chain », for example
 * `openai:OpenAI().chat.completions.create`, after imports, aliases, variables, attributes and wrappers have been followed.
 */
export interface Detector {
  id: string;
  kind: Kind;
  vendor: string;
  /** Module name, exact or prefix followed by `.` or `/`. */
  modules: string[];
  /** Tested on the chain after the module. */
  call: RegExp;
  what: Bi;
  confidence?: Confidence;
}

const chat: Bi = { fr: "appel à un modèle de langage", en: "call to a language model" };
const embed: Bi = { fr: "texte transformé en vecteur par un modèle", en: "text turned into a vector by a model" };
const store: Bi = { fr: "base de vecteurs", en: "vector store" };
const face: Bi = { fr: "traitement de visages", en: "processing of faces" };
const local: Bi = { fr: "modèle exécuté sur la machine", en: "model run on the machine itself" };

const CHAT_OPENAI = /(^|\.)(chat\.completions\.(create|parse|stream)|completions\.create|responses\.(create|parse|stream)|images\.(generate|edit)|audio\.(speech|transcriptions|translations)\.create)$/;
const LC_RUN = /(^|\.)(invoke|ainvoke|stream|astream|batch|abatch|predict|apredict|generate|agenerate|call|run|arun)$/;

export const DETECTORS: Detector[] = [
  { id: "openai-chat", kind: "llm", vendor: "openai", modules: ["openai"], call: CHAT_OPENAI, what: chat },
  { id: "openai-legacy", kind: "llm", vendor: "openai", modules: ["openai"], call: /^(ChatCompletion|Completion)\.a?create$/, what: chat },
  { id: "openai-embedding", kind: "embedding", vendor: "openai", modules: ["openai"], call: /(^|\.)(embeddings\.create|Embedding\.a?create)$/, what: embed },
  { id: "anthropic-messages", kind: "llm", vendor: "anthropic", modules: ["anthropic", "@anthropic-ai/sdk", "@anthropic-ai/bedrock-sdk"], call: /(^|\.)(messages\.(create|stream|parse)|completions\.create)$/, what: chat },
  { id: "mistral-chat", kind: "llm", vendor: "mistral", modules: ["mistralai", "@mistralai/mistralai"], call: /(^|\.)(chat|fim|agents)(\.(complete|complete_async|stream|stream_async|parse))?$/, what: chat },
  { id: "mistral-embedding", kind: "embedding", vendor: "mistral", modules: ["mistralai", "@mistralai/mistralai"], call: /(^|\.)embeddings(\.create(_async)?)?$/, what: embed },
  { id: "google-genai", kind: "llm", vendor: "google", modules: ["google.generativeai", "google.genai", "google:genai", "google:generativeai", "vertexai", "@google/generative-ai", "@google/genai", "@google-cloud/vertexai"], call: /(^|\.)(generate_content(_async|_stream)?|generateContent(Stream)?|send_message(_async|_stream)?|sendMessage(Stream)?|generate_images|generateImages)$/, what: chat },
  { id: "google-embedding", kind: "embedding", vendor: "google", modules: ["google.generativeai", "google.genai", "google:genai", "google:generativeai", "vertexai", "@google/generative-ai", "@google/genai"], call: /(^|\.)(embed_content|embedContent|get_embeddings|batchEmbedContents)$/, what: embed },
  { id: "cohere", kind: "llm", vendor: "cohere", modules: ["cohere", "cohere-ai"], call: /\)\.(v2\.)?(chat|chat_stream|chatStream|generate|rerank|classify)$/, what: chat },
  { id: "cohere-embedding", kind: "embedding", vendor: "cohere", modules: ["cohere", "cohere-ai"], call: /\)\.(v2\.)?embed$/, what: embed },
  { id: "groq", kind: "llm", vendor: "groq", modules: ["groq", "groq-sdk"], call: CHAT_OPENAI, what: chat },
  { id: "together", kind: "llm", vendor: "together", modules: ["together", "together-ai"], call: CHAT_OPENAI, what: chat },
  { id: "replicate", kind: "llm", vendor: "replicate", modules: ["replicate"], call: /(^|\.)(run|stream|predictions\.create)$/, what: chat },
  { id: "ollama", kind: "llm", vendor: "local", modules: ["ollama"], call: /(^|\.)(chat|generate)$/, what: chat },
  { id: "ollama-embedding", kind: "embedding", vendor: "local", modules: ["ollama"], call: /(^|\.)(embed|embeddings)$/, what: embed },
  { id: "openai-agents", kind: "llm", vendor: "openai", modules: ["agents", "@openai/agents"], call: /^(Runner(\(\))?\.)?(run|run_sync|run_streamed|runStreamed)$/, what: { fr: "agent lancé avec un modèle de langage", en: "agent run with a language model" } },
  { id: "litellm", kind: "llm", vendor: "router", modules: ["litellm"], call: /(^|\.)(a?completion|a?responses)$/, what: chat },
  { id: "litellm-embedding", kind: "embedding", vendor: "router", modules: ["litellm"], call: /(^|\.)a?embedding$/, what: embed },
  { id: "hf-inference", kind: "llm", vendor: "huggingface", modules: ["huggingface_hub", "@huggingface/inference"], call: /(InferenceClient|HfInference)\(\)\.(chat_completion|text_generation|chat\.completions\.create|chatCompletion|textGeneration|text_classification|textClassification|zero_shot_classification)$/, what: chat },
  { id: "bedrock", kind: "llm", vendor: "bedrock", modules: ["boto3"], call: /client\((bedrock-runtime|bedrock-agent-runtime)\)\.(invoke_model(_with_response_stream)?|converse(_stream)?|invoke_agent|retrieve_and_generate)$/, what: chat },
  { id: "bedrock-js", kind: "llm", vendor: "bedrock", modules: ["@aws-sdk/client-bedrock-runtime"], call: /^(InvokeModel|Converse)(Stream|WithResponseStream)?Command$/, what: chat },
  { id: "ai-sdk", kind: "llm", vendor: "router", modules: ["ai"], call: /^(\*\.)?(generateText|streamText|generateObject|streamObject|experimental_generateImage)$/, what: chat },
  { id: "ai-sdk-embedding", kind: "embedding", vendor: "router", modules: ["ai"], call: /^(\*\.)?embed(Many)?$/, what: embed },
  { id: "langchain-openai", kind: "llm", vendor: "openai", modules: ["langchain_openai", "@langchain/openai"], call: new RegExp(`^(\\w+\\.)*(Chat)?OpenAI\\(\\).*${LC_RUN.source}`), what: chat },
  { id: "langchain-azure", kind: "llm", vendor: "azure", modules: ["langchain_openai", "@langchain/openai"], call: new RegExp(`^(\\w+\\.)*Azure(Chat)?OpenAI\\(\\).*${LC_RUN.source}`), what: chat },
  { id: "langchain-anthropic", kind: "llm", vendor: "anthropic", modules: ["langchain_anthropic", "@langchain/anthropic"], call: LC_RUN, what: chat },
  { id: "langchain-mistral", kind: "llm", vendor: "mistral", modules: ["langchain_mistralai", "@langchain/mistralai"], call: LC_RUN, what: chat },
  { id: "langchain-ollama", kind: "llm", vendor: "local", modules: ["langchain_ollama", "@langchain/ollama"], call: LC_RUN, what: chat },
  // langchain.llms and langchain.chat_models: any class of these two modules, called directly or through a method
  { id: "langchain-model", kind: "llm", vendor: "router", modules: ["langchain", "langchain_community"], call: new RegExp(`^(llms|chat_models)\\.(\\w+\\.)*[A-Z]\\w*\\(\\)($|.*${LC_RUN.source})`), what: chat },
  { id: "langchain", kind: "llm", vendor: "router", modules: ["langchain", "langchain_community", "langchain_core", "@langchain/core"], call: new RegExp(`(ChatOpenAI|ChatAnthropic|ChatOllama|OpenAI|Ollama|HuggingFaceHub|LLMChain|RetrievalQA|ConversationalRetrievalChain|init_chat_model|initChatModel|create_agent|initialize_agent|AgentExecutor)(\\.from_\\w+)?\\(\\).*${LC_RUN.source}`), what: chat },
  { id: "langchain-embedding", kind: "embedding", vendor: "router", modules: ["langchain", "langchain_community", "langchain_openai", "langchain_huggingface", "@langchain/openai"], call: /Embeddings\(\)\.(a?embed_(query|documents)|embed(Query|Documents))$/, what: embed },
  { id: "llama-index", kind: "llm", vendor: "router", modules: ["llama_index", "llamaindex"], call: /(as_query_engine|asQueryEngine|as_chat_engine|asChatEngine)\(\)\.(a?query|a?chat|stream_chat)$|(OpenAI|Anthropic|Ollama|MistralAI)\(\)\.(a?complete|a?chat)$/, what: chat },

  { id: "transformers-pipeline", kind: "local-model", vendor: "local", modules: ["transformers", "@huggingface/transformers", "@xenova/transformers"], call: /(^|\.)pipeline$/, what: local },
  { id: "transformers-model", kind: "local-model", vendor: "local", modules: ["transformers"], call: /^(TF)?AutoModel\w*\.from_pretrained$|^\w+For[A-Z]\w+\.from_pretrained$/, what: local },
  { id: "vllm", kind: "local-model", vendor: "local", modules: ["vllm", "llama_cpp", "gpt4all", "ctransformers"], call: /^(LLM|Llama|GPT4All|AutoModelForCausalLM)\(\)(\.(generate|chat|create_chat_completion|create_completion))?(\(\))?$/, what: local },
  { id: "sentence-transformers", kind: "embedding", vendor: "local", modules: ["sentence_transformers"], call: /(SentenceTransformer|CrossEncoder)\(\)\.(encode\w*|predict|rank)$/, what: embed },
  { id: "fastembed", kind: "embedding", vendor: "local", modules: ["fastembed"], call: /TextEmbedding\(\)\.(embed|query_embed)$/, what: embed },
  { id: "spacy", kind: "local-model", vendor: "local", modules: ["spacy"], call: /^load$/, what: local },
  { id: "keras-model", kind: "ml", vendor: "local", modules: ["tensorflow", "keras", "tf_keras"], call: /(^|\.)(load_model|model_from_json)$/, what: local },
  { id: "sklearn", kind: "ml", vendor: "local", modules: ["sklearn", "xgboost", "lightgbm", "catboost"], call: /(Classifier|Regressor|Regression|SVC|NB)\(\)\.(predict|predict_proba|fit|fit_predict)$/, what: { fr: "modèle statistique appris", en: "learned statistical model" } },

  { id: "face-recognition", kind: "face", vendor: "local", modules: ["face_recognition"], call: /^(face_encodings|compare_faces|face_distance|face_locations|batch_face_locations|face_landmarks)$/, what: face },
  { id: "deepface", kind: "face", vendor: "local", modules: ["deepface"], call: /^DeepFace\.(verify|find|represent|extract_faces|stream|build_model)$/, what: face },
  { id: "deepface-analyze", kind: "emotion", vendor: "local", modules: ["deepface"], call: /^DeepFace\.analyze$/, what: { fr: "analyse d'un visage : âge, genre, émotion ou origine selon les options", en: "analysis of a face: age, gender, emotion or origin depending on options" } },
  { id: "fer", kind: "emotion", vendor: "local", modules: ["fer"], call: /FER\(\)\.(detect_emotions|top_emotion)$/, what: { fr: "émotion déduite d'un visage", en: "emotion inferred from a face" } },
  { id: "insightface", kind: "face", vendor: "local", modules: ["insightface"], call: /FaceAnalysis\(\)\.get$|get_model$/, what: face },
  { id: "dlib-face", kind: "face", vendor: "local", modules: ["dlib"], call: /^(get_frontal_face_detector|cnn_face_detection_model_v1|face_recognition_model_v1|shape_predictor)$/, what: face },
  { id: "face-api", kind: "face", vendor: "local", modules: ["face-api.js", "@vladmandic/face-api"], call: /^(\*\.)?(detectAllFaces|detectSingleFace|FaceMatcher)$/, what: face },

  { id: "chroma", kind: "vector-store", vendor: "local", modules: ["chromadb"], call: /collection\(\)\.(add|query|upsert)$/i, what: store },
  { id: "faiss", kind: "vector-store", vendor: "local", modules: ["faiss"], call: /^(Index\w+|index_factory|read_index)$/, what: store },
  { id: "pinecone", kind: "vector-store", vendor: "pinecone", modules: ["pinecone", "@pinecone-database/pinecone"], call: /index\(\)\.(\w+\(\)\.)?(upsert|query|search)$/i, what: store },
  { id: "qdrant", kind: "vector-store", vendor: "qdrant", modules: ["qdrant_client", "@qdrant/js-client-rest"], call: /QdrantClient\(\)\.(upsert|search|query_points|add|query)$/, what: store },
  { id: "langchain-store", kind: "vector-store", vendor: "local", modules: ["langchain_community.vectorstores", "langchain.vectorstores", "langchain_chroma"], call: /^\w+\.(from_documents|from_texts|afrom_documents|load_local)$/, what: store },
];

/** Shapes specific enough to be recognised when the client comes from another file. Medium confidence. */
export const SHAPES: { id: string; kind: Kind; vendor: string; call: RegExp; needs?: string[]; what: Bi }[] = [
  { id: "shape-chat-completions", kind: "llm", vendor: "router", call: /\.(beta\.)?chat\.completions\.(create|parse|stream)$/, what: chat },
  { id: "shape-responses", kind: "llm", vendor: "openai", call: /\.responses\.(create|parse|stream)$/, needs: ["model", "input"], what: chat },
  { id: "shape-messages", kind: "llm", vendor: "anthropic", call: /\.messages\.(create|stream)$/, needs: ["model", "max_tokens"], what: chat },
  { id: "shape-gemini", kind: "llm", vendor: "google", call: /\.(generate_content(_async)?|generateContent(Stream)?)$/, what: chat },
  { id: "shape-embeddings", kind: "embedding", vendor: "router", call: /\.embeddings\.create$/, needs: ["model", "input"], what: embed },
];

/** Manifest entries. Only the exact package name counts. */
export const PACKAGES: Record<string, string> = {
  openai: "openai", anthropic: "anthropic", "@anthropic-ai/sdk": "anthropic", mistralai: "mistral", "@mistralai/mistralai": "mistral",
  "google-generativeai": "google", "google-genai": "google", "@google/generative-ai": "google", "@google/genai": "google", "google-cloud-aiplatform": "google",
  cohere: "cohere", "cohere-ai": "cohere", groq: "groq", "groq-sdk": "groq", replicate: "replicate", ollama: "local", litellm: "router", ai: "router",
  "@ai-sdk/openai": "openai", "@ai-sdk/anthropic": "anthropic", "@ai-sdk/mistral": "mistral", "@ai-sdk/google": "google",
  langchain: "router", "langchain-openai": "openai", "langchain-anthropic": "anthropic", "langchain-community": "router", "@langchain/openai": "openai", "@langchain/core": "router", "llama-index": "router", llamaindex: "router",
  transformers: "local", "@huggingface/transformers": "local", "@xenova/transformers": "local", "sentence-transformers": "local", "huggingface-hub": "huggingface", vllm: "local", "llama-cpp-python": "local",
  "face-recognition": "local", deepface: "local", fer: "local", insightface: "local", dlib: "local", "face-api.js": "local", "@vladmandic/face-api": "local",
  chromadb: "local", "faiss-cpu": "local", "faiss-gpu": "local", "pinecone-client": "pinecone", pinecone: "pinecone", "qdrant-client": "qdrant",
};
