export type DayItemRef = { id: string; title: string; done: boolean };

export type ReplyMapping = {
  checkedIds: string[];
  uncheckedIds: string[];
  note: string;
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((w) => w.length >= 3);
}

function mentions(line: string, title: string): boolean {
  const nLine = normalize(line);
  const nTitle = normalize(title);
  if (nTitle.length >= 4 && nLine.includes(nTitle)) return true;
  const titleTokens = tokens(title);
  if (titleTokens.length === 0) return false;
  const hits = titleTokens.filter((token) => nLine.includes(token) || (token.length >= 5 && nLine.includes(token.slice(0, 4))));
  return hits.length > 0 && (hits.length === titleTokens.length || hits.some((token) => token.length >= 5));
}

function isNegative(line: string): boolean {
  const n = normalize(line);
  return /\b(pas fait|pas encore|non|rate|manque|oublie|oubliee|impossible)\b/.test(n);
}

function isPositive(line: string): boolean {
  const n = normalize(line);
  return /\b(fait|faite|ok|oui|coche|termine|terminee|avance|reussi|reussie|done)\b/.test(n);
}

export function mapReplyToDay(reply: string, items: DayItemRef[]): ReplyMapping {
  const lines = reply
    .split(/\n|[.;!?]/)
    .map((l) => l.trim())
    .filter(Boolean);
  const checked = new Set<string>();
  const unchecked = new Set<string>();
  const leftover: string[] = [];

  for (const line of lines) {
    const matched = items.filter((item) => mentions(line, item.title));
    if (matched.length === 0) {
      leftover.push(line);
      continue;
    }
    const negative = isNegative(line);
    const positive = isPositive(line) || !negative;
    for (const item of matched) {
      if (negative && !isPositive(line)) unchecked.add(item.id);
      else if (positive) checked.add(item.id);
    }
  }

  if (checked.size === 0 && unchecked.size === 0 && items.length > 0) {
    const whole = reply;
    for (const item of items) {
      if (mentions(whole, item.title)) {
        if (isNegative(whole) && !isPositive(whole)) unchecked.add(item.id);
        else checked.add(item.id);
      }
    }
  }

  return {
    checkedIds: [...checked],
    uncheckedIds: [...unchecked].filter((id) => !checked.has(id)),
    note: leftover.join("\n").trim() || reply.trim(),
  };
}

export function buildCheckinMessage(displayName: string, dayLabel: string, goalTitles: string[]): string {
  const name = displayName.trim() || "toi";
  const list =
    goalTitles.length === 0
      ? "Tu n'as pas encore posé d'objectifs pour aujourd'hui. On peut les écrire ensemble dans Doug."
      : `Voici ce que tu t'étais fixé :\n${goalTitles.map((t) => `• ${t}`).join("\n")}`;
  return [
    `Salut ${name} 👋`,
    `C'est l'heure de faire le point sur ${dayLabel}.`,
    list,
    "Dis-moi ce que tu as pu faire, ce qui a coincé, et comment tu te sens. Réponds ici, ou ouvre Doug pour cocher toi-même.",
  ].join("\n\n");
}
