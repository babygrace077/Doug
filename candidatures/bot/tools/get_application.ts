import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { findById, loadStore } from "../lib/applications";

export default defineTool({
  description: prompt`
    Load one candidature by id, n°, or LinkedIn job id.
    Use before preparing a packet or proposing an envoi.
  `,
  effect: "read",
  inputSchema: z.object({
    id: z.string().min(1).describe("Application id, n°, or LinkedIn job id"),
  }),
  async execute({ id }, ctx) {
    const store = await loadStore(ctx.host.kv);
    const app = findById(store.items, id);
    if (!app) {
      return { found: false as const, id, hint: "Unknown id. Call list_open first." };
    }
    return { found: true as const, application: app };
  },
});
