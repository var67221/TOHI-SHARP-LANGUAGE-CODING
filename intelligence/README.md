# TOHI Intelligence

The desktop and CLI share this optional Cloudflare Worker. For user configuration see the [desktop guide](../desktop/README.md#intelligence). No private key belongs in a client build.

To host a separate copy, deploy worker.mjs as an ES module with a recent Workers compatibility date and enable workers.dev or a custom hostname. Bind Workers AI as AI, the local Durable Object Budget as BUDGET with an initial SQLite class migration, and a rate limiter LIMIT with a unique namespace, limit 4 and period 60 seconds. Review account quotas before exposing the URL. Change the built-in URL in cli/intelligence.cjs for your build. The custom provider field expects the OpenAI chat format.

GET /models lists models. POST /v1/assist accepts JSON with model (an ID from [the model catalog](../cli/models.json)) and prompt. The service is public, requires Content-Length and rejects browser Origin headers. This check does not authenticate clients. A shared Durable Object limits all clients to 8 requests per minute and 80 per UTC day. Its persisted counter contains no prompts. Treat source sent to Workers AI as data shared with a third party.

## Agent loop

`tohi agent` drafts a program, checks it with the compiler and the lint pass, sends the failure and the offending lines back to the model, and repeats up to `--steps` times (default 4, maximum 8). A repeated draft is reported to the model as such.

```sh
tohi agent "print the first ten squares" -o squares.tohi
tohi agent --file main.tohi --test "add a discount function"
tohi agent --chat
```

Context holds the latest failure, the current program, its direct local imports and the last six requests of the session. Memory lasts for one process only. With `TOHI_ENDPOINT` set, the model gets system and user messages and may ask to read a bundled library or a project file. The shared service accepts about 6400 characters per prompt and limits requests, so it suits small programs.

Drafts are not run unless you pass `--test`, which runs terminal programs in a separate thread with a three second limit. This limits time and memory; it is not a security sandbox. Web programs are only compiled. `-o` never overwrites a file.
