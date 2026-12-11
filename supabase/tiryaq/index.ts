// «ترياق» — evidence-grounded medicine explainer (Supabase edge function, project zbm-lobby-screen)
// Every statement the AI writes must carry a verbatim quote from the official FDA label;
// quotes are verified here against the label text and unverified statements are dropped.
// Secrets: GEMINI_API_KEY (preferred) | OPENAI_API_KEY | ANTHROPIC_API_KEY ; optional OPENFDA_KEY
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = [/^https:\/\/ziivy12\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const PROMPT_VERSION = "v7";

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.some((r) => r.test(o)) ? o : "https://ziivy12.github.io",
    "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Vary": "Origin",
  };
}
const J = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "content-type": "application/json; charset=utf-8" } });

// ---------- label ----------
const LABEL_KEYS = [
  "boxed_warning", "indications_and_usage", "purpose", "dosage_and_administration", "dosage_forms_and_strengths",
  "contraindications", "do_not_use", "warnings_and_cautions", "warnings", "precautions", "general_precautions",
  "ask_doctor", "ask_doctor_or_pharmacist", "when_using", "stop_use", "adverse_reactions", "drug_interactions",
  "use_in_specific_populations", "pregnancy", "pregnancy_or_breast_feeding", "lactation", "nursing_mothers",
  "pediatric_use", "geriatric_use", "overdosage", "information_for_patients", "patient_medication_information",
  "spl_patient_package_insert", "keep_out_of_reach_of_children", "other_safety_information", "storage_and_handling",
  "active_ingredient", "spl_medguide",
];
const CAP: Record<string, number> = { adverse_reactions: 7000, drug_interactions: 9000, warnings_and_cautions: 9000, warnings: 9000, spl_patient_package_insert: 6000, spl_medguide: 7000, patient_medication_information: 6000, use_in_specific_populations: 6000 };

async function fetchLabel(setId: string) {
  const k = Deno.env.get("OPENFDA_KEY");
  const u = `https://api.fda.gov/drug/label.json?search=set_id:"${setId}"&limit=1${k ? `&api_key=${k}` : ""}`;
  const r = await fetch(u);
  if (!r.ok) throw new Error(`openfda ${r.status}`);
  const j = await r.json();
  const L = j.results?.[0];
  if (!L) throw new Error("label_not_found");
  return L;
}
function sectionsOf(L: any) {
  const out: Record<string, string> = {};
  for (const key of LABEL_KEYS) {
    const v = L[key];
    if (!v) continue;
    let t = (Array.isArray(v) ? v.join("\n") : String(v)).replace(/\s+/g, " ").trim();
    const cap = CAP[key] || 5000;
    if (t.length > cap) t = t.slice(0, cap) + " …";
    if (t.length > 3) out[key] = t;
  }
  return out;
}

// ---------- quote verification ----------
const norm = (s: string) => String(s || "").toLowerCase()
  .replace(/[‘’“”"'`]/g, "").replace(/[‐-―]/g, "-")
  .replace(/[^a-z0-9%.,;:\-/()µ ]+/g, " ").replace(/\s+/g, " ").trim();
function locate(q: string, secs: Record<string, string>, prefer: string): string | null {
  const nq = norm(q);
  if (nq.split(" ").length < 3) return null;
  const order = [prefer, ...Object.keys(secs).filter((k) => k !== prefer)];
  const ns: Record<string, string> = {};
  for (const k of order) if (secs[k]) ns[k] = norm(secs[k]);
  for (const k of order) if (ns[k]?.includes(nq)) return k;
  // tolerate a drifting tail: first 70% of the quote (>= 6 words) must match verbatim
  const w = nq.split(" ");
  if (w.length >= 9) {
    const head = w.slice(0, Math.max(6, Math.ceil(w.length * 0.7))).join(" ");
    for (const k of order) if (ns[k]?.includes(head)) return k;
  }
  return null;
}
function verifyList(list: any, secs: Record<string, string>, stats: { ok: number; drop: number }) {
  if (!Array.isArray(list)) return [];
  const out: any[] = [];
  for (const b of list) {
    if (!b || typeof b.t !== "string" || !b.t.trim()) continue;
    const s = locate(b.q, secs, String(b.s || ""));
    if (!s) { stats.drop++; continue; }
    stats.ok++;
    out.push({ t: b.t.trim().slice(0, 400), s, q: String(b.q).slice(0, 400) });
  }
  return out;
}

// ---------- prompts ----------
const RULES = `STRICT RULES (patient safety):
- Use ONLY the official FDA label text provided. Never add facts from your own knowledge. If the label says nothing about a topic, return an empty list for it.
- Every statement must include "s" = the exact section key it came from and "q" = a VERBATIM quote copied character-for-character from that section (6–30 English words, no paraphrase, no ellipsis). Statements whose quote cannot be found in the label are automatically deleted.
- Write "t" in clear, simple Modern Standard Arabic for patients and families (no dialect, no diacritics), max ~30 words, Western digits (0-9), keep units as written (mg, mL, mg/kg).
- Doses: report exactly what the label states, including the population (adults, children 12 years and over, etc.) and maximum daily dose. Never calculate, adapt or personalize a dose. When the label gives a dose as a number of tablets/caplets/capsules/mL, also state the strength of one unit as printed in the label (e.g. «قرصان (كل قرص 650 ملغ)»).
- Be precise and complete for safety items (do-not-use, serious warnings, overdose). Do not soften warnings. No marketing tone.
- Write drug names in Arabic followed by the English name in parentheses the first time.
- Terms: tablet/caplet = «قرص» (plural «أقراص»), capsule = «كبسولة», fever = «الحرارة». Never copy US phone numbers, US poison-center numbers or US-only services; for overdose/emergency say «اطلب المساعدة الطبية فوراً أو اتصل بالطوارئ».`;

const GROUP_HINT: Record<string, string> = {
  uses: "what it is used for",
  how: "how to take: dose by population, frequency, max per day, with/without food, duration limits",
  avoid: "do not use / contraindications",
  warnings: "most important warnings & precautions (liver, bleeding, allergy, driving, alcohol ...)",
  ask_doctor: "ask a doctor/pharmacist before use if ...",
  side_serious: "serious effects: stop and seek help",
  side_common: "common side effects",
  interactions: "medicines/foods/alcohol the label says interact",
  pregnancy: "pregnancy & breastfeeding",
  special: "children, elderly, kidney or liver patients",
  overdose: "overdose signs & what to do",
  storage: "storage",
};
const PART_A = ["uses", "how", "avoid", "warnings", "ask_doctor", "side_serious"];
const PART_B = ["side_common", "interactions", "pregnancy", "special", "overdose", "storage"];
const explainPrompt = (groups: string[], head: boolean) => `You are a senior clinical pharmacist writing a patient leaflet in Arabic from an official US FDA drug label.
${RULES}
Return ONLY JSON in exactly this shape:
{
${head ? ` "name_ar": "اسم قصير بالعربية (2-4 كلمات): الاسم التجاري أو العلمي كما يكتب في الخليج",
 "ingredients_ar": ["المادة الفعالة بالعربية (English)"],
 "class_ar": "الفئة الدوائية بكلمات بسيطة (from the label only; empty if not stated)",
 "summary": {"t": "جملتان تلخصان ما هو الدواء ولماذا يستخدم", "s": "section_key", "q": "verbatim quote"},
` : ""} "groups": {
${groups.map((g) => `  "${g}": [ {"t":"", "s":"", "q":""} ]   // ${GROUP_HINT[g]}`).join(",\n")}
 }
}
Order each list by clinical importance. Up to 6 items per list.`;

const ASK = `You are a clinical pharmacist answering a patient's question in Arabic using ONLY the official FDA label text provided.
${RULES}
Understand everyday wording and map it to label concepts (e.g. leafy green vegetables → vitamin K / diet; "before or after food" → meals; "sleepy" → drowsiness; "blood thinner" → anticoagulant). Search ALL sections, including the patient medication guide.
The answer must address exactly what was asked, and every cited quote must directly support that answer (not a different topic). If no quote directly answers the question, set "answered": false.
If the label does not answer the question, set "answered": false and say clearly in Arabic that the official label does not mention this and the patient should ask their pharmacist or doctor. Never guess.
Return ONLY JSON: {"answered": true, "answer_ar": "إجابة واضحة ومباشرة في 1-4 جمل", "cites": [{"s":"section_key","q":"verbatim quote"}]}`;

const INTERACT = `You are a clinical pharmacist. A patient keeps these medicines at home. For each finding below, the evidence quotes come verbatim from official FDA labels (or from an automatic duplicate-ingredient / same-class check). Explain each finding in Arabic using ONLY that evidence.
A bracketed table caption at the start of a quote (e.g. "[Table 3: Drugs that Can Increase the Risk of Bleeding]") tells what the listed drugs do; use it.
Severity: "high" if the evidence says contraindicated, increased risk of bleeding with an anticoagulant, do not use, avoid, boxed warning, serious bleeding/serotonin syndrome/overdose risk, or the same active ingredient twice; "moderate" if it says use caution, monitor, dose adjustment, may increase/decrease effect; "low" if minor; "info" if the quote actually says no clinically significant interaction.
Rules: no facts beyond the evidence; simple MSA, no diacritics; never tell the patient to stop a prescribed medicine on their own — advise asking the doctor or pharmacist.
Return ONLY JSON: {"items":[{"id":"same id","severity":"high|moderate|low|info","title_ar":"عنوان قصير","explain_ar":"شرح في 1-2 جمل","advice_ar":"ماذا يفعل المريض"}]}`;

const READ_BOX = `You read photos of medicine packages (box, blister, bottle, leaflet) for a pharmacy app in Oman / the Gulf.
Read ONLY what is printed. Do not guess an active ingredient that is not printed; if only the brand is visible, give the brand and leave ingredients empty.
Use international nonproprietary names in English for ingredients (e.g. "paracetamol", "ibuprofen", "amoxicillin", "clavulanic acid").
Return ONLY JSON:
{"is_medicine": true, "brand": "Panadol Extra", "ingredients": [{"name":"paracetamol","strength":"500 mg"}],
 "form": "tablet|capsule|syrup|suspension|drops|cream|ointment|gel|spray|inhaler|injection|suppository|other",
 "route": "oral|topical|ophthalmic|otic|nasal|inhalation|injection|rectal|vaginal|other",
 "text_seen": "the key printed words you used", "confidence": 0-100,
 "note_ar": "ملاحظة قصيرة إن كانت الصورة غير واضحة، وإلا نص فارغ"}`;

// ---------- AI ----------
type Img = { mime: string; data: string };
async function gemini(key: string, prompt: string, imgs: Img[], fast: boolean) {
  const def = fast ? "gemini-3.8-flash,gemini-3.5-flash-lite,gemini-flash-latest" : "gemini-3.8-flash,gemini-3.5-flash-lite,gemini-flash-latest";
  const models = (Deno.env.get(fast ? "GEMINI_FAST_MODELS" : "GEMINI_MODELS") || def).split(",").map((s) => s.trim()).filter(Boolean);
  const parts: unknown[] = [{ text: prompt }];
  for (const i of imgs) parts.push({ inline_data: { mime_type: i.mime, data: i.data } });
  let last = "";
  for (const m of models) {
    for (const think of fast ? [false] : [true, false]) {
      try {
        const gc: any = { responseMimeType: "application/json", maxOutputTokens: 12000 };
        if (think) gc.thinkingConfig = { thinkingLevel: "low" };
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: gc }),
          signal: AbortSignal.timeout(115000),
        });
        const j = await r.json();
        if (!r.ok) {
          last = `${m}: ${r.status} ${j?.error?.message || ""}`.slice(0, 300); console.warn("gemini", last);
          if (think && r.status === 400 && /think/i.test(last)) continue; // model without thinking levels
          break;
        }
        const t = (j.candidates?.[0]?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || "").join("");
        if (t) return { text: t, model: m };
        last = `${m}: empty`; break;
      } catch (e) { last = `${m}: ${e}`; break; }
    }
  }
  throw new Error(last);
}
async function openai(key: string, prompt: string, imgs: Img[]) {
  const m = Deno.env.get("OPENAI_MODEL") || "gpt-5";
  const content: unknown[] = [{ type: "text", text: prompt }];
  for (const i of imgs) content.push({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.data}` } });
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: m, messages: [{ role: "user", content }], response_format: { type: "json_object" } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`openai ${r.status} ${j?.error?.message || ""}`);
  return { text: j.choices[0].message.content, model: m };
}
async function anthropic(key: string, prompt: string, imgs: Img[]) {
  const m = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-5";
  const content: unknown[] = imgs.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.data } }));
  content.push({ type: "text", text: prompt });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: m, max_tokens: 12000, messages: [{ role: "user", content }] }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`anthropic ${r.status} ${j?.error?.message || ""}`);
  return { text: (j.content || []).map((c: any) => c.text || "").join(""), model: m };
}
function parse(t: string) {
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  return JSON.parse(t.slice(s, e + 1));
}
async function ai(prompt: string, imgs: Img[] = [], fast = false) {
  const G = Deno.env.get("GEMINI_API_KEY"), O = Deno.env.get("OPENAI_API_KEY"), A = Deno.env.get("ANTHROPIC_API_KEY");
  const errs: string[] = [];
  if (G) try { const o = await gemini(G, prompt, imgs, fast); return { json: parse(o.text), model: o.model }; } catch (e) { errs.push(String(e)); }
  if (O) try { const o = await openai(O, prompt, imgs); return { json: parse(o.text), model: o.model }; } catch (e) { errs.push(String(e)); }
  if (A) try { const o = await anthropic(A, prompt, imgs); return { json: parse(o.text), model: o.model }; } catch (e) { errs.push(String(e)); }
  throw new Error(errs.join(" | ").slice(0, 600) || "no_key");
}
const labelBlock = (secs: Record<string, string>) =>
  "OFFICIAL FDA LABEL SECTIONS (key: text):\n" + Object.entries(secs).map(([k, v]) => `### ${k}\n${v}`).join("\n\n");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------- handlers ----------
async function explain(setId: string, ip: string) {
  const L = await fetchLabel(setId);
  const ver = `${L.version || ""}:${L.effective_time || ""}`;
  const ck = `explain:${PROMPT_VERSION}:${setId}:${ver}`;
  const { data: cached } = await sb.rpc("tiryaq_cache_get", { p_k: ck });
  if (cached) return { ...cached, cached: true };
  const { data: rl } = await sb.rpc("tiryaq_hit", { p_ip: ip, p_op: "explain" });
  if (rl && rl.ok === false) return { error: "rate", why: rl.why };
  const secs = sectionsOf(L);
  if (!Object.keys(secs).length) throw new Error("empty_label");
  const brand = L.openfda?.brand_name?.[0] || "", gen = L.openfda?.generic_name?.[0] || "";
  const tail = `\n\nProduct: ${brand} (${gen})\n\n${labelBlock(secs)}`;
  const [oa, ob] = await Promise.all([ai(explainPrompt(PART_A, true) + tail), ai(explainPrompt(PART_B, false) + tail).catch(() => null)]);
  const r = { ...(oa.json || {}), groups: { ...(oa.json?.groups || {}), ...(ob?.json?.groups || {}) } };
  const out = oa;
  const stats = { ok: 0, drop: 0 };
  const groups: Record<string, any[]> = {};
  for (const g of ["uses", "how", "avoid", "warnings", "ask_doctor", "side_common", "side_serious", "interactions", "pregnancy", "special", "overdose", "storage"])
    groups[g] = verifyList(r.groups?.[g], secs, stats);
  const summary = verifyList(r.summary ? [r.summary] : [], secs, stats)[0] || null;
  const res = {
    ok: true, set_id: setId, version: ver, model: out.model,
    name_ar: String(r.name_ar || "").slice(0, 120),
    ingredients_ar: (Array.isArray(r.ingredients_ar) ? r.ingredients_ar : []).map((x: any) => String(x).slice(0, 120)).slice(0, 8),
    class_ar: String(r.class_ar || "").slice(0, 160),
    summary, groups, verified: stats.ok, dropped: stats.drop,
  };
  if (stats.ok >= 3) await sb.rpc("tiryaq_cache_put", { p_k: ck, p_v: res });
  return res;
}

async function ask(setId: string, q: string) {
  const L = await fetchLabel(setId);
  const secs = sectionsOf(L);
  const out = await ai(`${ASK}\n\nPatient question (Arabic): ${q}\n\n${labelBlock(secs)}`, [], true);
  const r = out.json || {};
  const stats = { ok: 0, drop: 0 };
  const cites = verifyList((r.cites || []).map((c: any) => ({ ...c, t: "-" })), secs, stats).map(({ s, q }) => ({ s, q }));
  const answered = !!r.answered && cites.length > 0;
  return {
    ok: true, answered, model: out.model,
    answer_ar: answered ? String(r.answer_ar || "").slice(0, 1200)
      : (r.answered ? "لم نتمكن من ربط الإجابة بنص النشرة الرسمية بشكل موثوق، لذلك لا نعرضها. اسأل الصيدلي أو الطبيب." : String(r.answer_ar || "النشرة الرسمية لا تذكر ذلك. اسأل الصيدلي أو الطبيب.").slice(0, 600)),
    cites: answered ? cites : [],
  };
}

async function interact(items: any[]) {
  const clean = items.slice(0, 30).map((x) => ({
    id: String(x.id).slice(0, 40), kind: String(x.kind).slice(0, 20),
    a: String(x.a || "").slice(0, 120), b: String(x.b || "").slice(0, 120),
    evidence: (Array.isArray(x.evidence) ? x.evidence : []).slice(0, 4).map((e: any) => ({
      label_of: String(e.label_of || "").slice(0, 120), section: String(e.section || "").slice(0, 60), quote: String(e.quote || "").slice(0, 700),
    })),
  }));
  const out = await ai(`${INTERACT}\n\nFINDINGS:\n${JSON.stringify(clean, null, 1)}`);
  const ids = new Set(clean.map((c) => c.id));
  const its = (out.json?.items || []).filter((i: any) => ids.has(String(i.id))).map((i: any) => ({
    id: String(i.id), severity: ["high", "moderate", "low", "info"].includes(i.severity) ? i.severity : "moderate",
    title_ar: String(i.title_ar || "").slice(0, 160), explain_ar: String(i.explain_ar || "").slice(0, 600), advice_ar: String(i.advice_ar || "").slice(0, 400),
  }));
  return { ok: true, items: its, model: out.model };
}

async function readBox(imgs: Img[]) {
  const out = await ai(READ_BOX, imgs);
  const r = out.json || {};
  return {
    ok: true, model: out.model, is_medicine: r.is_medicine !== false,
    brand: String(r.brand || "").slice(0, 120),
    ingredients: (Array.isArray(r.ingredients) ? r.ingredients : []).slice(0, 6).map((i: any) => ({ name: String(i?.name || "").slice(0, 80), strength: String(i?.strength || "").slice(0, 40) })).filter((i: any) => i.name),
    form: String(r.form || "").slice(0, 30), route: String(r.route || "").slice(0, 30),
    text_seen: String(r.text_seen || "").slice(0, 300), confidence: Math.max(0, Math.min(100, Number(r.confidence) || 0)),
    note_ar: String(r.note_ar || "").slice(0, 300),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  const ready = !!(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("OPENAI_API_KEY") || Deno.env.get("ANTHROPIC_API_KEY"));
  if (req.method === "GET") return J(req, { ready, v: PROMPT_VERSION });
  if (req.method !== "POST") return J(req, { error: "method" }, 405);
  if (!ready) return J(req, { error: "not_ready" }, 503);

  let body: any;
  try { body = await req.json(); } catch { return J(req, { error: "bad_json" }, 400); }
  const op = String(body?.op || "");
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();

  try {
    if (op === "explain") {
      const id = String(body.set_id || "");
      if (!UUID.test(id)) return J(req, { error: "bad_id" }, 400);
      // cache hits are free; the rate limit counts only when the AI will actually run
      const r = await explain(id, ip);
      return J(req, r, (r as any).error === "rate" ? 429 : 200);
    }
    const { data: rl } = await sb.rpc("tiryaq_hit", { p_ip: ip, p_op: op });
    if (rl && rl.ok === false) return J(req, { error: "rate", why: rl.why }, 429);
    if (op === "ask") {
      const id = String(body.set_id || ""), q = String(body.q || "").trim().slice(0, 300);
      if (!UUID.test(id) || q.length < 3) return J(req, { error: "bad_input" }, 400);
      return J(req, await ask(id, q));
    }
    if (op === "interact") {
      if (!Array.isArray(body.items) || !body.items.length) return J(req, { error: "bad_input" }, 400);
      return J(req, await interact(body.items));
    }
    if (op === "read_box") {
      const imgs: Img[] = (Array.isArray(body?.images) ? body.images : []).slice(0, 3)
        .filter((i: any) => typeof i?.data === "string" && /^image\/(jpeg|png|webp)$/.test(i?.mime) && i.data.length < 2_800_000);
      if (!imgs.length) return J(req, { error: "no_image" }, 400);
      return J(req, await readBox(imgs));
    }
    return J(req, { error: "bad_op" }, 400);
  } catch (e) {
    const m = String(e);
    console.error("tiryaq", op, m.slice(0, 600));
    if (m.includes("label_not_found")) return J(req, { error: "label_not_found" }, 404);
    return J(req, { error: "ai_failed" }, 502);
  }
});
