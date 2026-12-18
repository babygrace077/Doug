import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  findById,
  isOpen,
  loadStore,
  saveStore,
  type ApplicationPacket,
} from "../lib/applications";

export default defineTool({
  description: prompt`
    Build and store the candidature packet for one open offer: subject, body,
    attachment hints, and ordered steps that follow the offer's procedure.
    Does not send anything. Call send_after_valide after the user says valide.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    id: z.string().min(1),
    subject: z.string().min(1),
    body: z.string().min(1),
    attachmentHints: z.array(z.string()).optional().default([]),
    steps: z
      .array(z.string())
      .min(1)
      .describe("Ordered steps matching the offer procedure"),
    procedureKind: z.enum(["email", "portal", "linkedin", "unknown"]).optional(),
    applyTarget: z.string().optional(),
  }),
  async execute(input, ctx) {
    const store = await loadStore(ctx.host.kv);
    const app = findById(store.items, input.id);
    if (!app) {
      return { ok: false as const, error: "not_found", id: input.id };
    }
    if (!isOpen(app)) {
      return {
        ok: false as const,
        error: "already_closed",
        id: app.id,
        postule: app.postule,
        statut: app.statut,
        hint: "Offer already sent or abandoned. Skip it.",
      };
    }
    if (input.procedureKind) app.procedureKind = input.procedureKind;
    if (input.applyTarget) app.applyTarget = input.applyTarget;

    const packet: ApplicationPacket = {
      preparedAt: new Date().toISOString(),
      subject: input.subject,
      body: input.body,
      attachmentHints: input.attachmentHints,
      steps: input.steps,
      procedureKind: app.procedureKind,
      applyTarget: app.applyTarget,
    };
    app.packet = packet;
    if (!app.statut.toLowerCase().startsWith("prête") && !app.statut.toLowerCase().startsWith("prete")) {
      app.statut = "Prête, à valider";
    }
    await saveStore(ctx.host.kv, store);
    return {
      ok: true as const,
      id: app.id,
      packet,
      next: "Show the packet to the user. Only call send_after_valide after they reply « valide ».",
    };
  },
});
