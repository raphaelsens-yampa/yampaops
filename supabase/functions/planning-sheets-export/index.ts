// Exporta o Planejamento Comercial para o Google Sheets, sempre dentro da pasta raiz do Drive.
// A tela pergunta se atualiza a planilha atual (a mais recente criada por esta exportação na pasta)
// ou gera uma nova. Recebe as abas já montadas pela tela; só Admin/Tático podem exportar.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.23.8";

const SHEETS_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const DRIVE_URL = "https://connector-gateway.lovable.dev/google_drive/drive/v3";
/** Pasta raiz das exportações no Google Drive. */
const ROOT_FOLDER_ID = "1wxj-IQBcJrPj-4ldu_wMrhlBHSRiVPbY";
/** Marca as planilhas criadas por esta exportação, para nunca sobrescrever outra planilha da pasta. */
const APP_TAG = { key: "yampaExport", value: "planejamento-comercial" };
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Cell = z.union([z.string().max(5000), z.number().finite(), z.null()]);
const Tabs = z.array(z.object({
  title: z.string().trim().min(1).max(90).regex(/^[^\[\]*?:\/\\']+$/, "nome de aba inválido"),
  headerRow: z.number().int().min(0).max(50),
  moneyColumns: z.array(z.number().int().min(0).max(59)).max(60).default([]),
  totalRows: z.array(z.number().int().min(0).max(1999)).max(200).default([]),
  rows: z.array(z.array(Cell).max(60)).min(1).max(2000),
})).min(1).max(15);
const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("lookup") }),
  z.object({ action: z.literal("export"), mode: z.enum(["new", "update"]), title: z.string().trim().min(1).max(150), sheets: Tabs }),
]);
type Tab = z.infer<typeof Tabs>[number];

class GatewayError extends Error {
  constructor(public service: string, public status: number, public details: string) { super(`${service} [${status}]: ${details}`); }
}

async function gateway(service: "Google Sheets" | "Google Drive", method: string, path: string, body?: unknown): Promise<any> {
  const drive = service === "Google Drive";
  const response = await fetch(`${drive ? DRIVE_URL : SHEETS_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      "X-Connection-Api-Key": Deno.env.get(drive ? "GOOGLE_DRIVE_API_KEY" : "GOOGLE_SHEETS_API_KEY")!,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const details = await response.text();
    console.error(`${service} request failed [${response.status}] ${method} ${path}: ${details}`);
    throw new GatewayError(service, response.status, details.slice(0, 1000));
  }
  return response.json();
}

interface CurrentSheet { spreadsheetId: string; name: string; url: string; modifiedTime: string | null }
const urlOf = (id: string) => `https://docs.google.com/spreadsheets/d/${id}/edit`;

/** Planilha atual = a mais recente criada por esta exportação dentro da pasta raiz. */
async function currentSheet(): Promise<CurrentSheet | null> {
  const query = new URLSearchParams({
    q: `'${ROOT_FOLDER_ID}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.spreadsheet' and appProperties has { key='${APP_TAG.key}' and value='${APP_TAG.value}' }`,
    orderBy: "createdTime desc", pageSize: "1", fields: "files(id,name,modifiedTime)",
    supportsAllDrives: "true", includeItemsFromAllDrives: "true",
  });
  const file = (await gateway("Google Drive", "GET", `/files?${query}`)).files?.[0];
  return file ? { spreadsheetId: file.id, name: file.name, url: urlOf(file.id), modifiedTime: file.modifiedTime ?? null } : null;
}

/** Grava as abas na planilha: reaproveita as de mesmo nome (limpando valores e formatos) e cria as que faltam. */
async function writeTabs(id: string, title: string, tabs: Tab[], removeOthers: boolean) {
  const meta = await gateway("Google Sheets", "GET", `/spreadsheets/${id}?fields=sheets.properties(sheetId,title,gridProperties)`);
  const existing = (meta.sheets ?? []).map((s: any) => s.properties as { sheetId: number; title: string; gridProperties?: { rowCount?: number; columnCount?: number } });
  const used = new Set<number>(existing.map((s: { sheetId: number }) => s.sheetId));
  const widthOf = (t: Tab) => Math.max(...t.rows.map((row) => row.length), 1);
  const ids: number[] = [];
  const structure: unknown[] = [{ updateSpreadsheetProperties: { properties: { title, locale: "pt_BR", timeZone: "America/Sao_Paulo" }, fields: "title,locale,timeZone" } }];
  tabs.forEach((t, index) => {
    const found = existing.find((s: { title: string }) => s.title === t.title);
    if (found) {
      ids.push(found.sheetId);
      structure.push({ unmergeCells: { range: { sheetId: found.sheetId } } });
      structure.push({ updateCells: { range: { sheetId: found.sheetId }, fields: "*" } });
      structure.push({ updateSheetProperties: { properties: { sheetId: found.sheetId, index, gridProperties: { frozenRowCount: t.headerRow + 1, rowCount: Math.max(found.gridProperties?.rowCount ?? 1000, t.rows.length + 50), columnCount: Math.max(found.gridProperties?.columnCount ?? 26, widthOf(t)) } }, fields: "index,gridProperties.frozenRowCount,gridProperties.rowCount,gridProperties.columnCount" } });
    } else {
      let sheetId = 0;
      do { sheetId = 1 + Math.floor(Math.random() * 2_000_000_000); } while (used.has(sheetId));
      used.add(sheetId);
      ids.push(sheetId);
      structure.push({ addSheet: { properties: { sheetId, title: t.title, index, gridProperties: { rowCount: Math.max(1000, t.rows.length + 50), columnCount: Math.max(26, widthOf(t)), frozenRowCount: t.headerRow + 1 } } } });
    }
  });
  // Planilha nova: sai a aba vazia padrão. Na atualização, abas que não são do planejamento ficam como estão.
  if (removeOthers) for (const s of existing) if (!tabs.some((t) => t.title === s.title)) structure.push({ deleteSheet: { sheetId: s.sheetId } });
  await gateway("Google Sheets", "POST", `/spreadsheets/${id}:batchUpdate`, { requests: structure });

  // RAW: textos nunca viram fórmula; números seguem como números.
  await gateway("Google Sheets", "POST", `/spreadsheets/${id}/values:batchUpdate`, {
    valueInputOption: "RAW",
    data: tabs.map((t) => ({ range: `'${t.title}'!A1`, values: t.rows.map((row) => row.map((v) => v ?? "")) })),
  });

  // Formatação é acabamento: se falhar, a planilha com os dados continua válida.
  try {
    const requests = tabs.flatMap((t, i) => {
      const sheetId = ids[i], width = widthOf(t);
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
        // Linhas de totais: fundo cinza, letra preta em negrito.
        ...t.totalRows.filter((row) => row < t.rows.length).map((row) => ({ repeatCell: { range: { sheetId, startRowIndex: row, endRowIndex: row + 1, startColumnIndex: 0, endColumnIndex: width }, cell: { userEnteredFormat: { textFormat: { bold: true, foregroundColor: { red: 0, green: 0, blue: 0 } }, backgroundColor: { red: 0.85, green: 0.85, blue: 0.85 } } }, fields: "userEnteredFormat(textFormat,backgroundColor)" } })),
        { autoResizeDimensions: { dimensions: { sheetId, dimension: "COLUMNS", startIndex: 1, endIndex: width } } },
      ];
    });
    await gateway("Google Sheets", "POST", `/spreadsheets/${id}:batchUpdate`, { requests });
  } catch (e) {
    console.error("Formatação ignorada:", e instanceof Error ? e.message : e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!Deno.env.get("LOVABLE_API_KEY") || !Deno.env.get("GOOGLE_SHEETS_API_KEY") || !Deno.env.get("GOOGLE_DRIVE_API_KEY")) return json({ error: "Google Sheets e Google Drive precisam estar conectados a este projeto." }, 500);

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
  const input = parsed.data;

  try {
    if (input.action === "lookup") return json({ current: await currentSheet() });
    const { title, sheets: tabs, mode } = input;
    if (new Set(tabs.map((t) => t.title)).size !== tabs.length) return json({ error: "abas com nomes repetidos" }, 400);

    if (mode === "update") {
      // A planilha a atualizar é sempre decidida aqui, nunca pelo navegador.
      const current = await currentSheet();
      if (!current) return json({ error: "no_current_sheet" }, 409);
      await writeTabs(current.spreadsheetId, title, tabs, false);
      return json({ spreadsheetId: current.spreadsheetId, url: current.url, mode });
    }
    const created = await gateway("Google Drive", "POST", "/files?supportsAllDrives=true&fields=id", {
      name: title, mimeType: "application/vnd.google-apps.spreadsheet", parents: [ROOT_FOLDER_ID], appProperties: { [APP_TAG.key]: APP_TAG.value },
    });
    const id = created.id as string;
    await writeTabs(id, title, tabs, true);
    return json({ spreadsheetId: id, url: urlOf(id), mode });
  } catch (e) {
    if (e instanceof GatewayError) return json({ error: `Falha na comunicação com o ${e.service}`, service: e.service, status: e.status, details: e.details }, e.status);
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "erro inesperado" }, 500);
  }
});
