import { asDay } from "./dates";
import { sql } from "./db";
import { newId } from "./ids";

export type DayItem = {
  id: string;
  owner_sub: string;
  day: string;
  category_id: string | null;
  goal_id: string | null;
  title: string;
  done: boolean;
  sort_order: number;
};

export type GoalRow = {
  id: string;
  owner_sub: string;
  category_id: string;
  title: string;
  kind: string;
  year: number | null;
  start_date: string | null;
  end_date: string | null;
  notes: string;
  archived: boolean;
};

export async function listDayItems(ownerSub: string, day: string): Promise<DayItem[]> {
  const rows = await sql<DayItem>(
    `select id, owner_sub, day::text as day, category_id, goal_id, title, done, sort_order
     from day_items where owner_sub = $1 and day = $2 order by sort_order, created_at`,
    [ownerSub, day],
  );
  return rows.map((row) => ({ ...row, day: asDay(row.day), done: Boolean(row.done) }));
}

export async function activeGoalsForDay(ownerSub: string, day: string): Promise<GoalRow[]> {
  const year = Number(day.slice(0, 4));
  const rows = await sql<GoalRow>(
    `select id, owner_sub, category_id, title, kind, year, start_date::text as start_date, end_date::text as end_date, notes, archived
     from goals
     where owner_sub = $1 and archived = false
       and (
         (kind = 'yearly' and year = $2)
         or (kind = 'period' and start_date <= $3 and end_date >= $3)
       )
     order by created_at`,
    [ownerSub, year, day],
  );
  return rows.map((row) => ({
    ...row,
    start_date: row.start_date ? asDay(row.start_date) : null,
    end_date: row.end_date ? asDay(row.end_date) : null,
    archived: Boolean(row.archived),
  }));
}

export async function ensureDaySuggestions(ownerSub: string, day: string): Promise<DayItem[]> {
  const existing = await listDayItems(ownerSub, day);
  if (existing.length > 0) return existing;
  const goals = await activeGoalsForDay(ownerSub, day);
  for (const [index, goal] of goals.entries()) {
    await sql(
      `insert into day_items (id, owner_sub, day, category_id, goal_id, title, done, sort_order)
       values ($1, $2, $3, $4, $5, $6, false, $7)`,
      [newId(), ownerSub, day, goal.category_id, goal.id, goal.title, index],
    );
  }
  return listDayItems(ownerSub, day);
}
