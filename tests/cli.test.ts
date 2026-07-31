import test from "node:test";
import assert from "node:assert/strict";

import { parseArgs, run } from "../src/cli.ts";

test("parses the documented flags", () => {
  const options = parseArgs(["chat.json", "--max-tokens", "3000", "--pretty"]);
  assert.equal(options.input, "chat.json");
  assert.equal(options.maxTokens, 3000);
  assert.equal(options.pretty, true);
  assert.equal(options.keepSystem, true);
});

test("rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});

test("run returns two without a file", () => {
  assert.equal(run(["--max-tokens", "10"]), 2);
});
