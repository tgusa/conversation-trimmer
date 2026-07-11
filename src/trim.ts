import type { ChatMessage, Conversation, Role } from "./tokens.ts";
import { estimateConversationTokens, estimateMessageTokens } from "./tokens.ts";

export type TrimOptions = {
  maxTokens: number;
  keepSystem?: boolean;
};

export type TrimResult = {
  conversation: Conversation;
  dropped: number;
  tokensBefore: number;
  tokensAfter: number;
};

const ROLES: Role[] = ["system", "user", "assistant", "tool"];

export function parseMessage(value: unknown, index: number): ChatMessage {
  if (typeof value !== "object" || value === null) {
    throw new TypeError(`message ${index} must be an object`);
  }
  const record = value as Record<string, unknown>;
  const role = record.role;
  if (typeof role !== "string" || !ROLES.includes(role as Role)) {
    throw new TypeError(`message ${index} has an invalid role`);
  }
  const content = record.content;
  if (typeof content !== "string") {
    throw new TypeError(`message ${index} needs string content`);
  }
  const message: ChatMessage = { role: role as Role, content };
  if (typeof record.name === "string") {
    message.name = record.name;
  }
  return message;
}

export function parseConversation(value: unknown): Conversation {
  if (typeof value !== "object" || value === null) {
    throw new TypeError("conversation must be an object");
  }
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.messages)) {
    throw new TypeError("conversation.messages must be an array");
  }
  const messages = record.messages.map((item, index) => parseMessage(item, index));
  const conversation: Conversation = { messages };
  if (typeof record.model === "string") {
    conversation.model = record.model;
  }
  return conversation;
}

export function trimConversation(conversation: Conversation, options: TrimOptions): TrimResult {
  const maxTokens = Math.floor(options.maxTokens);
  if (!Number.isFinite(maxTokens) || maxTokens <= 0) {
    throw new RangeError("maxTokens must be a positive number");
  }
  const keepSystem = options.keepSystem ?? true;
  const messages = conversation.messages.slice();
  const tokensBefore = estimateConversationTokens(conversation);
  let total = tokensBefore;
  let dropped = 0;
  let index = 0;
  while (total > maxTokens && index < messages.length) {
    const candidate = messages[index];
    if (keepSystem && candidate.role === "system") {
      index += 1;
      continue;
    }
    total -= estimateMessageTokens(candidate);
    messages.splice(index, 1);
    dropped += 1;
  }
  const trimmed: Conversation = { messages };
  if (conversation.model !== undefined) {
    trimmed.model = conversation.model;
  }
  return {
    conversation: trimmed,
    dropped,
    tokensBefore,
    tokensAfter: estimateConversationTokens(trimmed),
  };
}
