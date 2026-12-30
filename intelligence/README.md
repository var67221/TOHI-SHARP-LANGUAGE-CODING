# TOHI Intelligence

The desktop and CLI share this optional Cloudflare Worker. For user configuration see the [desktop guide](../desktop/README.md#intelligence). No private key belongs in a client build.

To host a separate copy, deploy worker.mjs as an ES module with a recent Workers compatibility date and enable workers.dev or a custom hostname. Bind Workers AI as AI, the local Durable Object Budget as BUDGET with an initial SQLite class migration, and a rate limiter LIMIT with a unique namespace, limit 4 and period 60 seconds. Review account quotas before exposing the URL. Change the built-in URL in cli/intelligence.cjs for your build. The custom provider field expects the OpenAI chat format.

GET /models lists models. POST /v1/assist accepts JSON with model (an ID from [the model catalog](../cli/models.json)) and prompt. The service is public, requires Content-Length and rejects browser Origin headers. This check does not authenticate clients. A shared Durable Object limits all clients to 8 requests per minute and 80 per UTC day. Its persisted counter contains no prompts. Treat source sent to Workers AI as data shared with a third party.
