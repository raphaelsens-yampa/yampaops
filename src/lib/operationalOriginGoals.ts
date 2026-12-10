import type { OriginFilter } from "./origins";

export const OPERATIONAL_DEFAULT_ORIGIN: OriginFilter = "yampa";

interface OriginGoal {
  origem_cliente?: string | null;
  category_id?: string | null;
  metric_id?: string;
  scope?: string | null;
  team_id?: string | null;
  user_id?: string | null;
  campaign_id?: string | null;
  period_start: string;
  period_end: string;
}

const originOf = (g: OriginGoal) => String(g.origem_cliente ?? "").trim().toLowerCase();
const groupOf = (g: OriginGoal) => JSON.stringify([
  g.category_id ?? g.metric_id, g.scope ?? "company", g.team_id, g.user_id, g.campaign_id,
]);

/** General targets belong to Yampa only when no matching explicit target exists. */
export function operationalOriginGoals<T extends OriginGoal>(goals: T[], origin: OriginFilter): T[] {
  const explicitYampa = goals.filter((g) => originOf(g) === "yampa");
  return goals.filter((g) => {
    const o = originOf(g);
    if (o) return origin === "all" || o === origin;
    if (origin === "4blue") return false;
    return !explicitYampa.some((y) => groupOf(y) === groupOf(g)
      && y.period_start <= g.period_end && y.period_end >= g.period_start);
  });
}