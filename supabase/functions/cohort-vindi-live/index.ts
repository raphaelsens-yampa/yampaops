// Consulta em tempo real na API da Vindi para os e-mails do Cohort de campanha.
// Mantém o Metabase como fonte oficial e processa em lotes com paginação no cliente.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.23.8";
import { bestVindiSubscription, selectCohortTargets, vindiCustomerPhone } from "./vindi.ts";

const BASE = "https://app.vindi.com.br/api/v1";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const BodySchema = z.object({
  campaign_id: z.string().uuid(),
  mode: z.enum(["missing", "all"]).default("missing"),
  offset: z.number().int().min(0).default(0),
  batch_size: z.number().int().min(1).max(200).default(40),
  time_budget_ms: z.number().int().min(5000).max(120000).default(60000),
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function vindi(path: string): Promise<any> {
  const key = Deno.env.get("VINDI_API_KEY")!.trim();
  const response = await fetch(`${BASE}${path}`, {
    headers: { Authorization: "Basic " + btoa(`${key}:`) },
  });
  if (!response.ok) {
    const error = new Error(`Vindi ${path} ${response.status}: ${(await response.text()).slice(0, 200)}`) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status ?? 0;
      if (status !== 429 && status < 500) throw error;
      await sleep(600 * (attempt + 1));
    }
  }
  throw lastError;
}

async function listAll(resource: "customers" | "subscriptions", query: string): Promise<any[]> {
  const output: any[] = [];
  for (let page = 1; page < 200; page++) {
    const path = `/${resource}?per_page=50&page=${page}&sort_by=id&sort_order=asc&query=${encodeURIComponent(query)}`;
    const body = await withRetry(() => vindi(path));
    const items = body?.[resource] ?? [];
    output.push(...items);
    if (items.length < 50) break;
  }
  return output;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!Deno.env.get("VINDI_API_KEY")) return json({ error: "VINDI_API_KEY missing" }, 500);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "unauthorized" }, 401);
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "unauthorized" }, 401);
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", userData.user.id);
  const allowed = (roles ?? []).some((row: any) => row.role === "admin" || row.role === "tatico");
  if (!allowed) return json({ error: "forbidden" }, 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { campaign_id, mode, offset, batch_size, time_budget_ms } = parsed.data;
  const startedAt = Date.now();

  const { data: contacts, error: contactsError } = await admin
    .from("campaign_cohort_contacts")
    .select("id, email_norm, email, phone")
    .eq("campaign_id", campaign_id)
    .order("email_norm", { ascending: true });
  if (contactsError) return json({ error: contactsError.message }, 500);

  const { data: existing, error: existingError } = await admin
    .from("campaign_cohort_results")
    .select("contact_id, status, source")
    .eq("campaign_id", campaign_id);
  if (existingError) return json({ error: existingError.message }, 500);

  const targets = selectCohortTargets(contacts ?? [], existing ?? [], mode);
  const total = targets.length;
  const slice = targets.slice(offset, offset + batch_size);
  let processed = 0;
  let matched = 0;
  let active = 0;
  let canceled = 0;
  let trial = 0;
  let never = 0;
  let unknown = 0;
  let phoneFilled = 0;
  const errors: string[] = [];

  for (const contact of slice) {
    if (Date.now() - startedAt > time_budget_ms) break;
    const email = String(contact.email_norm || contact.email || "").trim().toLowerCase();
    processed++;
    if (!email) continue;

    try {
      const customers = await listAll("customers", `email=${email}`);
      let phone: string | null = null;
      const subscriptions: any[] = [];
      for (const customer of customers) {
        if (!phone) phone = vindiCustomerPhone(customer);
        subscriptions.push(...await listAll("subscriptions", `customer_id=${customer.id}`));
      }
      const best = bestVindiSubscription(subscriptions);
      const status = best?.status ?? "never";
      if (best) matched++;
      if (status === "active") active++;
      else if (status === "canceled") canceled++;
      else if (status === "trial") trial++;
      else if (status === "unknown") unknown++;
      else never++;

      const row = {
        campaign_id,
        contact_id: contact.id,
        email_norm: email,
        status,
        mrr: status === "active" || status === "canceled" ? best?.mrr ?? 0 : 0,
        plan_name: best?.plan ?? null,
        offer_name: best?.plan ?? null,
        origem_cliente: null,
        started_at: best?.started ?? null,
        canceled_at: best?.canceled ?? null,
        churn_type: null,
        source: best ? "vindi_live" : null,
        churn_source: best?.canceled ? "vindi" : null,
        snapshot_date: null,
        computed_at: new Date().toISOString(),
      };
      const { error: deleteError } = await admin
        .from("campaign_cohort_results")
        .delete()
        .eq("campaign_id", campaign_id)
        .eq("contact_id", contact.id);
      if (deleteError) throw deleteError;
      const { error: insertError } = await admin.from("campaign_cohort_results").insert(row);
      if (insertError) throw insertError;

      if (phone && contact.phone !== phone) {
        const { error: phoneError } = await admin
          .from("campaign_cohort_contacts")
          .update({ phone, updated_at: new Date().toISOString() })
          .eq("id", contact.id);
        if (phoneError) errors.push(`${email}: telefone — ${phoneError.message}`);
        else phoneFilled++;
      }
      await sleep(60);
    } catch (error) {
      errors.push(`${email}: ${(error as Error)?.message ?? String(error)}`);
    }
  }

  const nextOffset = offset + processed;
  return json({
    campaign_id,
    mode,
    total,
    offset,
    processed,
    next_offset: nextOffset < total ? nextOffset : null,
    done: nextOffset >= total,
    matched,
    active,
    trial,
    canceled,
    never,
    unknown,
    phones: phoneFilled,
    errors: errors.slice(0, 20),
  });
});
