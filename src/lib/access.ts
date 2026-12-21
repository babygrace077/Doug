import { sql } from "./db";
import { error } from "./http";

export type AccessRole = "self" | "mentor";

export type Access = {
  ownerSub: string;
  role: AccessRole;
};

export async function resolveAccess(
  viewerSub: string,
  requestedOwner: string | null | undefined,
): Promise<Access | Response> {
  const ownerSub = (requestedOwner ?? "").trim() || viewerSub;
  if (ownerSub === viewerSub) return { ownerSub, role: "self" };
  const rows = await sql<{ id: string }>(
    "select id from mentorships where mentor_sub = $1 and mentee_sub = $2 limit 1",
    [viewerSub, ownerSub],
  );
  if (rows.length === 0) {
    return error("Tu n'as pas accès à cet espace.", 403);
  }
  return { ownerSub, role: "mentor" };
}

export function forbidMentorReview(access: Access): Response | null {
  if (access.role !== "self") {
    return error("Le mentor ne peut pas valider ni envoyer le bilan du mentoré.", 403);
  }
  return null;
}

export function ownerFromRequest(request: Request): string | null {
  const url = new URL(request.url);
  return url.searchParams.get("pour");
}
