import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { findById, loadStore, saveStore } from "../lib/applications";

export default defineTool({
  description: prompt`
    Update statut, postule flag, procedure fields, or relance date for one
    candidature. Mark postule=true only after a real send (or confirm_sent).
  `,
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().min(1),
    statut: z.string().optional(),
    postule: z.boolean().optional(),
    procedureKind: z.enum(["email", "portal", "linkedin", "unknown"]).optional(),
    applyTarget: z.string().optional(),
    procedureNotes: z.string().optional(),
    relance: z.string().optional(),
    limite: z.string().optional(),
  }),
  async execute(input, ctx) {
    const store = await loadStore(ctx.host.kv);
    const app = findById(store.items, input.id);
    if (!app) {
      return { ok: false as const, error: "not_found", id: input.id };
    }
    if (input.statut !== undefined) app.statut = input.statut;
    if (input.postule !== undefined) app.postule = input.postule;
    if (input.procedureKind !== undefined) app.procedureKind = input.procedureKind;
    if (input.applyTarget !== undefined) app.applyTarget = input.applyTarget;
    if (input.procedureNotes !== undefined) app.procedureNotes = input.procedureNotes;
    if (input.relance !== undefined) app.relance = input.relance;
    if (input.limite !== undefined) app.limite = input.limite;
    await saveStore(ctx.host.kv, store);
    return { ok: true as const, application: app };
  },
});
