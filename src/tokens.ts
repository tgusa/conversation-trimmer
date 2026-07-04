export type Role = "system" | "user" | "assistant" | "tool";

export type ChatMessage = {
  role: Role;
  content: string;
  name?: string;
};

export type Conversation = {
  model?: string;
  messages: ChatMessage[];
};

const CHARS_PER_TOKEN = 4;
const MESSAGE_OVERHEAD = 4;

export function estimateTextTokens(text: string): number {
  if (text.length === 0) {
    return 0;
  }
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function estimateMessageTokens(message: ChatMessage): number {
  const content = estimateTextTokens(message.content);
  const name = message.name === undefined ? 0 : estimateTextTokens(message.name);
  return content + name + MESSAGE_OVERHEAD;
}

export function estimateConversationTokens(conversation: Conversation): number {
  let total = 0;
  for (const message of conversation.messages) {
    total += estimateMessageTokens(message);
  }
  return total;
}
