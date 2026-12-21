import { requireIdentity } from "../../cursor/identity.js";
import { error } from "./http";

export type Person = {
  sub: string;
  name: string;
  email: string;
  stage: string;
};

export async function requirePerson(request: Request): Promise<Person | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return error("Cette action est réservée à une personne connectée.", 403);
  }
  const stage = identity.stage === "preview" ? "preview" : "production";
  const sub = stage === "preview" ? `preview:${identity.sub}` : identity.sub;
  return {
    sub,
    name: identity.name || "",
    email: identity.email || "",
    stage,
  };
}
