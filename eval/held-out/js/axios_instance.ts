import axios from "axios";
const api = axios.create({ baseURL: "https://api.anthropic.com/v1" });
export const send = (body: object) => api.post("/messages", body); //@ endpoint
