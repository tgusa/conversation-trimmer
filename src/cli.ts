import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import type { Conversation } from "./tokens.ts";
import { parseConversation, trimConversation } from "./trim.ts";

export type CliOptions = {
  input: string | null;
  maxTokens: number | null;
  keepSystem: boolean;
  output: string | null;
  pretty: boolean;
  help: boolean;
};

const HELP = `ctrim - trim a conversation JSON file to a token ceiling

usage:
  node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000

flags:
  --max-tokens <n>  token ceiling (required)
  --keep-system     pin system messages (default)
  --drop-system     allow system messages to be dropped
  --output <path>   write JSON to a file instead of stdout
  --pretty          indent the output JSON
  --help            print this text`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    input: null,
    maxTokens: null,
    keepSystem: true,
    output: null,
    pretty: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--max-tokens") {
      const raw = argv[i + 1];
      if (raw === undefined) {
        throw new Error("--max-tokens needs a value");
      }
      options.maxTokens = Number(raw);
      i += 1;
    } else if (arg === "--output") {
      const raw = argv[i + 1];
      if (raw === undefined) {
        throw new Error("--output needs a value");
      }
      options.output = raw;
      i += 1;
    } else if (arg === "--keep-system") {
      options.keepSystem = true;
    } else if (arg === "--drop-system") {
      options.keepSystem = false;
    } else if (arg === "--pretty") {
      options.pretty = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (options.input === null) {
      options.input = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return options;
}

export function run(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(String(error));
    return 2;
  }
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  if (options.input === null) {
    console.error("missing conversation file");
    return 2;
  }
  const maxTokens = options.maxTokens;
  if (maxTokens === null || !Number.isFinite(maxTokens) || maxTokens <= 0) {
    console.error("--max-tokens must be a positive number");
    return 2;
  }
  let raw: string;
  try {
    raw = readFileSync(options.input, "utf8");
  } catch {
    console.error(`cannot read ${options.input}`);
    return 1;
  }
  let conversation: Conversation;
  try {
    conversation = parseConversation(JSON.parse(raw));
  } catch (error) {
    console.error(`invalid conversation: ${String(error)}`);
    return 2;
  }
  const result = trimConversation(conversation, {
    maxTokens,
    keepSystem: options.keepSystem,
  });
  const payload = `${JSON.stringify(result.conversation, null, options.pretty ? 2 : 0)}\n`;
  if (options.output === null) {
    process.stdout.write(payload);
  } else {
    writeFileSync(options.output, payload, "utf8");
  }
  console.error(`dropped ${result.dropped} message(s); tokens ${result.tokensBefore} -> ${result.tokensAfter}`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(run(process.argv.slice(2)));
}
