import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { isOpen, loadStore } from "../lib/applications";

export default defineTool({
  description: prompt`
    List candidatures that are still open: not yet sent (postule=false)
    and not abandoned. Already-checked / sent offers are omitted.
    Call this first when the user asks what remains to do.
  `,
  effect: "read",
  inputSchema: z.object({
    groupe: z.enum(["Toutes", "Enregistrées", "Afrique"]).optional().default("Toutes"),
  }),
  async execute({ groupe }, ctx) {
    const store = await loadStore(ctx.host.kv);
    const open = store.items.filter((a) => {
      if (!isOpen(a)) return false;
      if (groupe === "Toutes") return true;
      return a.groupe === groupe;
    });
    const parseLimite = (limite: string): number => {
      if (!limite || limite === "—") return Number.POSITIVE_INFINITY;
      const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(limite.trim());
      if (!m) return Number.POSITIVE_INFINITY;
      return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    };
    const withDeadline = [...open].sort((a, b) => parseLimite(a.limite) - parseLimite(b.limite));
    return {
      count: withDeadline.length,
      seededAt: store.seededAt,
      items: withDeadline.map((a) => ({
        id: a.id,
        n: a.n,
        poste: a.poste,
        entreprise: a.entreprise,
        lieu: a.lieu,
        limite: a.limite,
        statut: a.statut,
        groupe: a.groupe,
        procedureKind: a.procedureKind,
        applyTarget: a.applyTarget,
        hasPacket: Boolean(a.packet),
      })),
    };
  },
});
