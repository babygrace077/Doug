import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { findById, loadStore, saveStore, type SendRecord } from "../lib/applications";

export default defineTool({
  description: prompt`
    Mark a candidature as sent after the portal/e-mail procedure completed
    (manual handoff or user confirmation). Idempotent if already postule=true.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().min(1),
    note: z.string().optional().describe("Optional send note / date"),
    relance: z.string().optional().describe("Suggested follow-up date DD/MM/YYYY"),
  }),
  async execute({ id, note, relance }, ctx) {
    const store = await loadStore(ctx.host.kv);
    const app = findById(store.items, id);
    if (!app) {
      return { ok: false as const, error: "not_found", id };
    }
    if (app.postule) {
      return { ok: true as const, deduped: true as const, application: app };
    }
    const day = new Date().toISOString().slice(0, 10);
    const record: SendRecord = {
      at: new Date().toISOString(),
      mode: "recorded",
      detail: note ?? "User confirmed send completed",
      approved: true,
    };
    app.postule = true;
    app.statut = note ? `envoyée (${note})` : `envoyée (${day})`;
    app.lastSend = record;
    if (relance) app.relance = relance;
    await saveStore(ctx.host.kv, store);
    return { ok: true as const, application: app };
  },
});
