# conversation-trimmer

A small CLI that trims a conversation JSON file to a token ceiling. It drops the oldest turns first, pins system prompts by default, and leaves every other field untouched.

## Quick start

Run it with Node 22. There is no install step and no dependency tree.

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```

A realistic input file:

```json
{
  "model": "small-chat",
  "messages": [
    { "role": "system", "content": "You are a terse assistant." },
    { "role": "user", "content": "Summarise the changelog." },
    { "role": "assistant", "content": "Here are the three main changes." }
  ]
}
```

The trimmed conversation goes to stdout, the summary to stderr:

```text
dropped 6 message(s); tokens 4312 -> 2987
```

## How it works

- `src/tokens.ts` estimates tokens with a character heuristic: four characters per token plus four tokens of overhead per message.
- `src/trim.ts` validates the JSON shape and removes the oldest non-system message until the total fits.
- `src/cli.ts` parses flags, reads the file, and writes the result.

System messages stay pinned by default because dropping the instructions usually changes model behaviour more than dropping old turns.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--max-tokens` | required | Ceiling for the estimated token count. |
| `--keep-system` | on | Pin system messages while trimming. |
| `--drop-system` | off | Allow system messages to be dropped too. |
| `--output` | stdout | Write the trimmed JSON to a file. |
| `--pretty` | off | Indent the output JSON by two spaces. |
| `--help` | | Print the flag list. |

Exit codes: `0` success, `1` the file could not be read, `2` bad flags or invalid conversation JSON.

## Tests

```sh
node --experimental-strip-types --test tests/*.test.ts
```

The tests cover the estimator, the trimming loop, pinned system messages, and argument parsing. Token counts are estimates, not model-specific tokenizer output, so treat the ceiling as a budget rather than an exact limit.

## License

MIT. See `LICENSE`.
