import { useState } from "react";
export function Chat() {
  const [messages, setMessages] = useState<string[]>([]);
  const create = () => setMessages([...messages, "completion"]);
  return <button onClick={create}>{messages.length}</button>;
}
