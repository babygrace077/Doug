import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  findById,
  isOpen,
  loadStore,
  saveStore,
  type SendRecord,
} from "../lib/applications";

/**
 * Parks for human approval in the playground (the user's « valide »).
 * After approval: webhook email send when configured; otherwise records a
 * manual handoff that follows the offer procedure (portal / LinkedIn / mailto).
 */
export default defineTool({
  description: prompt`
    Submit one prepared candidature AFTER the user said « valide ».
    This tool always parks for explicit approval before running.
    Never call it for offers already marked postule=true.
    Requires a packet from prepare_packet first.
  `,
  needsApproval: true,
  effect: "write",
  dryRunResult: ({ id }) => ({
    ok: false as const,
    dryRun: true as const,
    id,
    hint: "Dry-run: no send.",
  }),
  inputSchema: z.object({
    id: z.string().min(1),
    confirmeValide: z
      .literal(true)
      .describe("Must be true: user explicitly said valide for this offer"),
  }),
  async execute({ id, confirmeValide }, ctx) {
    if (confirmeValide !== true) {
      return { ok: false as const, error: "valide_required" };
    }
    const store = await loadStore(ctx.host.kv);
    const app = findById(store.items, id);
    if (!app) {
      return { ok: false as const, error: "not_found", id };
    }
    if (!isOpen(app)) {
      return {
        ok: false as const,
        error: "already_sent_or_abandoned",
        id: app.id,
        postule: app.postule,
        statut: app.statut,
      };
    }
    if (!app.packet) {
      return {
        ok: false as const,
        error: "packet_missing",
        id: app.id,
        hint: "Call prepare_packet first.",
      };
    }

    const dedupeKey = `send-done:${app.id}:${app.packet.preparedAt}`;
    const prior = await ctx.host.kv.get(dedupeKey);
    if (prior) {
      return { ok: true as const, deduped: true as const, prior };
    }

    const webhook = process.env.CANDIDATURES_SEND_WEBHOOK?.trim();
    const kind = app.packet.procedureKind;
    const now = new Date().toISOString();

    if (kind === "email" && webhook) {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to: app.applyTarget.replace(/^mailto:/i, ""),
          subject: app.packet.subject,
          body: app.packet.body,
          attachmentHints: app.packet.attachmentHints,
          applicationId: app.id,
          entreprise: app.entreprise,
          poste: app.poste,
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        return {
          ok: false as const,
          error: "webhook_failed",
          status: res.status,
          detail: text.slice(0, 500),
        };
      }
      const record: SendRecord = {
        at: now,
        mode: "webhook",
        detail: `Webhook ${webhook} → ${res.status}`,
        approved: true,
      };
      app.postule = true;
      app.statut = `envoyée (${now.slice(0, 10)})`;
      app.lastSend = record;
      await saveStore(ctx.host.kv, store);
      await ctx.host.kv.put(dedupeKey, record);
      return { ok: true as const, mode: "webhook" as const, application: app };
    }

    if (kind === "email") {
      const record: SendRecord = {
        at: now,
        mode: "manual_email",
        detail: "No CANDIDATURES_SEND_WEBHOOK; hand off mailto packet after approval.",
        approved: true,
      };
      app.lastSend = record;
      app.statut = "Valide — envoi e-mail manuel requis";
      await saveStore(ctx.host.kv, store);
      return {
        ok: true as const,
        mode: "manual_email" as const,
        mailto: app.applyTarget.startsWith("mailto:")
          ? app.applyTarget
          : `mailto:${app.applyTarget}`,
        subject: app.packet.subject,
        body: app.packet.body,
        attachmentHints: app.packet.attachmentHints,
        steps: app.packet.steps,
        next: "User must send the e-mail, then call confirm_sent for this id.",
      };
    }

    const record: SendRecord = {
      at: now,
      mode: "manual_portal",
      detail: `Approved portal/LinkedIn handoff → ${app.applyTarget}`,
      approved: true,
    };
    app.lastSend = record;
    app.statut = "Valide — procédure portail à terminer";
    await saveStore(ctx.host.kv, store);
    return {
      ok: true as const,
      mode: "manual_portal" as const,
      applyTarget: app.applyTarget,
      steps: app.packet.steps,
      subject: app.packet.subject,
      body: app.packet.body,
      attachmentHints: app.packet.attachmentHints,
      next: "Guide the user through the portal steps, then call confirm_sent when done.",
    };
  },
});
