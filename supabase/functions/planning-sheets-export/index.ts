// Cria uma planilha nova no Google Sheets com as abas do Planejamento Comercial.
// Recebe as abas já montadas pela tela; só Admin/Tático podem exportar.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.23.8";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Cell = z.union([z.string().max(5000), z.number().finite(), z.null()]);
const BodySchema = z.object({
  title: z.string().trim().min(1).max(150),
  sheets: z.array(z.object({
    title: z.string().trim().min(1).max(90).regex(/^[^\[\]*?:\/\\']+$/, "nome de aba inválido"),
    headerRow: z.number().int().min(0).max(50),
    moneyColumns: z.array(z.number().int().min(0).max(59)).max(60).default([]),
    rows: z.array(z.array(Cell).max(60)).min(1).max(2000),
  })).min(1).max(15),
});

class GatewayError extends Error {
  constructor(public status: number, public details: string) { super(`Google Sheets [${status}]: ${details}`); }
}

async function sheets(path: string, body: unknown): Promise<any> {
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      "X-Connection-Api-Key": Deno.env.get("GOOGLE_SHEETS_API_KEY")!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const details = await response.text();
    console.error(`Gateway request failed [${response.status}] ${path}: ${details}`);
    throw new GatewayError(response.status, details.slice(0, 1000));
  }
  return response.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!Deno.env.get("LOVABLE_API_KEY") || !Deno.env.get("GOOGLE_SHEETS_API_KEY")) return json({ error: "Google Sheets não está conectado a este projeto." }, 500);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "unauthorized" }, 401);
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "unauthorized" }, 401);
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userData.user.id);
  if (!(roles ?? []).some((row: { role: string }) => row.role === "admin" || row.role === "tatico")) return json({ error: "forbidden" }, 403);

  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "invalid json" }, 400); }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const { title, sheets: tabs } = parsed.data;
  if (new Set(tabs.map((t) => t.title)).size !== tabs.length) return json({ error: "abas com nomes repetidos" }, 400);

  try {
    const created = await sheets("/spreadsheets", {
      properties: { title, locale: "pt_BR", timeZone: "America/Sao_Paulo" },
      sheets: tabs.map((t) => ({ properties: { title: t.title, gridProperties: { frozenRowCount: t.headerRow + 1 } } })),
    });
    const id = created.spreadsheetId as string;
    // RAW: textos nunca viram fórmula; números seguem como números.
    await sheets(`/spreadsheets/${id}/values:batchUpdate`, {
      valueInputOption: "RAW",
      data: tabs.map((t) => ({ range: `'${t.title}'!A1`, values: t.rows.map((row) => row.map((v) => v ?? "")) })),
    });
    // Formatação é acabamento: se falhar, a planilha com os dados continua válida.
    try {
      const requests = (created.sheets as Array<{ properties: { sheetId: number } }>).flatMap((s, i) => {
        const sheetId = s.properties.sheetId, t = tabs[i];
        const width = Math.max(...t.rows.map((row) => row.length), 1);
        return [
          { repeatCell: { range: { sheetId, startRowIndex: t.headerRow, endRowIndex: t.headerRow + 1, startColumnIndex: 0, endColumnIndex: width }, cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.96, blue: 0.99 } } }, fields: "userEnteredFormat(textFormat,backgroundColor)" } },
          // Dinheiro (MRR) como moeda sem centavos; demais números com separador de milhar e duas casas só onde houver fração.
          ...Array.from({ length: width }, (_, col) => {
            const money = t.moneyColumns.includes(col);
            const values = t.rows.slice(t.headerRow + 1).map((row) => row[col]).filter((v): v is number => typeof v === "number");
            if (!money && !values.length) return null;
            const numberFormat = money
              ? { type: "CURRENCY", pattern: '"R$ "#,##0' }
              : { type: "NUMBER", pattern: values.some((v) => !Number.isInteger(v)) ? "#,##0.00" : "#,##0" };
            return { repeatCell: { range: { sheetId, startRowIndex: t.headerRow + 1, startColumnIndex: col, endColumnIndex: col + 1 }, cell: { userEnteredFormat: { numberFormat } }, fields: "userEnteredFormat.numberFormat" } };
          }).filter((request) => request !== null),
          { autoResizeDimensions: { dimensions: { sheetId, dimension: "COLUMNS", startIndex: 1, endIndex: width } } },
        ];
      });
      await sheets(`/spreadsheets/${id}:batchUpdate`, { requests });
    } catch (e) {
      console.error("Formatação ignorada:", e instanceof Error ? e.message : e);
    }
    return json({ spreadsheetId: id, url: created.spreadsheetUrl ?? `https://docs.google.com/spreadsheets/d/${id}/edit` });
  } catch (e) {
    if (e instanceof GatewayError) return json({ error: "Falha ao criar a planilha no Google Sheets", status: e.status, details: e.details }, e.status);
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "erro inesperado" }, 500);
  }
});
