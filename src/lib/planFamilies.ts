export type PlanFamily = "+Controle" | "+Lucro" | "+Clareza" | "+Resultado" | "Time Financeiro";

const FAMILIES: { name: PlanFamily; aliases: string[]; color: string }[] = [
  { name: "+Controle", aliases: ["control", "+controle"], color: "hsl(var(--plan-control))" },
  { name: "+Lucro", aliases: ["profit", "+lucro"], color: "hsl(var(--plan-profit))" },
  { name: "+Clareza", aliases: ["+clareza", "clarity"], color: "hsl(var(--plan-clarity))" },
  { name: "+Resultado", aliases: ["+resultado", "result"], color: "hsl(var(--plan-result))" },
  { name: "Time Financeiro", aliases: ["time financeiro", "+sucesso", "teamfin"], color: "hsl(var(--plan-teamfin))" },
];

/** As cinco famílias, na ordem usada em mixes e tabelas. */
export const PLAN_FAMILY_NAMES: PlanFamily[] = FAMILIES.map((family) => family.name);

/** Only explicit aliases and their billing suffixes may enter a family. */
export function planFamily(name: string): PlanFamily | null {
  const normalized = name.trim().toLowerCase();
  if (/\bbpo\b/.test(normalized)) return "Time Financeiro";
  return FAMILIES.find((family) => family.aliases.some((alias) => normalized === alias || normalized.startsWith(`${alias} - `)))?.name ?? null;
}

export function planColor(name: string): string {
  return FAMILIES.find((family) => family.name === planFamily(name))?.color ?? "hsl(var(--muted-foreground))";
}
/** Bônus Iluminismo is a bonus plan, kept out of plan-mix analysis. */
export function isExcludedPlan(name: string): boolean {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().startsWith("bonus iluminismo");
}
