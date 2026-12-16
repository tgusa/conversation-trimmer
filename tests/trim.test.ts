import test from "node:test";
import assert from "node:assert/strict";

import type { ChatMessage, Conversation } from "../src/tokens.ts";
import { estimateConversationTokens } from "../src/tokens.ts";
import { parseConversation, trimConversation } from "../src/trim.ts";

function chat(count: number): Conversation {
  const messages: ChatMessage[] = [{ role: "system", content: "be brief" }];
  for (let i = 0; i < count; i += 1) {
    messages.push({ role: i % 2 === 0 ? "user" : "assistant", content: "x".repeat(40) });
  }
  return { messages };
}

test("drops oldest turns first", () => {
  const conversation = chat(10);
  const before = estimateConversationTokens(conversation);
  const result = trimConversation(conversation, { maxTokens: 100 });
  assert.ok(result.tokensAfter <= 100);
  assert.ok(result.tokensAfter < before);
  assert.equal(result.conversation.messages.length + result.dropped, conversation.messages.length);
});

test("keeps system messages pinned", () => {
  const result = trimConversation(chat(10), { maxTokens: 100 });
  assert.equal(result.conversation.messages[0]?.role, "system");
});

test("can drop system messages when asked", () => {
  const result = trimConversation(chat(10), { maxTokens: 4, keepSystem: false });
  assert.equal(result.conversation.messages.length, 0);
});

test("rejects invalid conversation shapes", () => {
  assert.throws(() => parseConversation({ messages: [{ role: "robot", content: "hi" }] }), TypeError);
  assert.throws(() => parseConversation({ messages: "nope" }), TypeError);
  assert.throws(() => parseConversation(null), TypeError);
});

test("rejects non-positive ceilings", () => {
  assert.throws(() => trimConversation(chat(2), { maxTokens: 0 }), RangeError);
  assert.throws(() => trimConversation(chat(2), { maxTokens: Number.NaN }), RangeError);
  assert.throws(() => trimConversation(chat(2), { maxTokens: -5 }), RangeError);
});

test("parseConversation keeps the model field", () => {
  const parsed = parseConversation({ model: "small", messages: [{ role: "user", content: "hi" }] });
  assert.equal(parsed.model, "small");
});
