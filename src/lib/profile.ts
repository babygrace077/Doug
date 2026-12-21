import { sql } from "./db";
import { DEFAULT_CATEGORIES, DEFAULT_CHECKIN_HOUR, DEFAULT_TIMEZONE } from "./defaults";
import { newId, newReferralCode } from "./ids";
import type { Person } from "./session";

export type Profile = {
  owner_sub: string;
  display_name: string;
  whatsapp_e164: string | null;
  checkin_hour: number;
  checkin_minute: number;
  timezone: string;
  referral_code: string;
  pending_mentor_name: string | null;
  onboarded_at: string | null;
};

export async function ensureProfile(person: Person): Promise<Profile> {
  const existing = await sql<Profile>("select * from profiles where owner_sub = $1", [person.sub]);
  if (existing[0]) {
    await seedLocalMenteeIfNeeded(person);
    return existing[0];
  }

  let code = newReferralCode();
  for (let i = 0; i < 5; i += 1) {
    const clash = await sql("select 1 from profiles where referral_code = $1", [code]);
    if (clash.length === 0) break;
    code = newReferralCode();
  }

  await sql(
    `insert into profiles (owner_sub, display_name, timezone, referral_code, checkin_hour)
     values ($1, $2, $3, $4, $5)`,
    [person.sub, person.name || "Moi", DEFAULT_TIMEZONE, code, DEFAULT_CHECKIN_HOUR],
  );

  for (const [index, category] of DEFAULT_CATEGORIES.entries()) {
    const id = newId();
    await sql(
      `insert into categories (id, owner_sub, name, color, sort_order) values ($1, $2, $3, $4, $5)`,
      [id, person.sub, category.name, category.color, index],
    );
    await sql(`insert into visions (category_id, owner_sub, sentence) values ($1, $2, '')`, [id, person.sub]);
  }

  await seedLocalMenteeIfNeeded(person);
  const created = await sql<Profile>("select * from profiles where owner_sub = $1", [person.sub]);
  return created[0];
}

async function seedLocalMenteeIfNeeded(person: Person): Promise<void> {
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (published || process.env.NODE_ENV === "production") return;

  const menteeSub = "local:mentee-demo";
  const already = await sql("select 1 from profiles where owner_sub = $1", [menteeSub]);
  if (already.length === 0) {
    await sql(
      `insert into profiles (owner_sub, display_name, whatsapp_e164, timezone, referral_code, onboarded_at)
       values ($1, $2, $3, $4, $5, now())`,
      [menteeSub, "Camille Exemple", "+237600000001", DEFAULT_TIMEZONE, "CAMILLE1"],
    );
    const catId = newId();
    await sql(
      `insert into categories (id, owner_sub, name, color, sort_order) values ($1, $2, $3, $4, 0)`,
      [catId, menteeSub, "Santé", "#4F7A62"],
    );
    await sql(`insert into visions (category_id, owner_sub, sentence) values ($1, $2, $3)`, [
      catId,
      menteeSub,
      "Prendre soin de mon corps avec douceur, un jour après l'autre.",
    ]);
    await sql(
      `insert into goals (id, owner_sub, category_id, title, kind, year) values ($1, $2, $3, $4, 'yearly', $5)`,
      [newId(), menteeSub, catId, "Marcher 20 minutes chaque jour", 2026],
    );
  }

  const link = await sql("select 1 from mentorships where mentor_sub = $1 and mentee_sub = $2", [
    person.sub,
    menteeSub,
  ]);
  if (link.length === 0) {
    await sql(`insert into mentorships (id, mentor_sub, mentee_sub) values ($1, $2, $3)`, [
      newId(),
      person.sub,
      menteeSub,
    ]);
  }
}

export async function getProfile(ownerSub: string): Promise<Profile | null> {
  const rows = await sql<Profile>("select * from profiles where owner_sub = $1", [ownerSub]);
  return rows[0] ?? null;
}
