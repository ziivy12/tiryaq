/* ترياق — app */
(() => {
"use strict";
const D = window.TQ_DATA;
const FN = "https://ndivzngrcfqasrrnbqpc.supabase.co/functions/v1/tiryaq";
const FDA = "https://api.fda.gov/drug/label.json";
const RX = "https://rxnav.nlm.nih.gov/REST";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = (n, cls = "i") => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const AR_RE = /[؀-ۿ]/;
// model glitch guard: Arabic text must not contain Cyrillic/CJK characters or Latin glued into Arabic words
const BAD_TXT = /[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]|[a-z][\u0600-\u06FF]|[\u0600-\u06FF][a-z]/i;
const okTxt = (t) => typeof t === "string" && t.trim() && !BAD_TXT.test(t);
let AI_READY = null;

/* ---------- small utils ---------- */
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), 2600); }
const memo = new Map();
async function getJSON(url, { ttl = 3600e3, timeout = 20000 } = {}) {
  if (memo.has(url)) return memo.get(url);
  const k = "tq:" + url;
  try { const c = JSON.parse(sessionStorage.getItem(k) || "null"); if (c && Date.now() - c.t < ttl) { memo.set(url, c.v); return c.v; } } catch {}
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 404) return null; throw new Error(j?.error?.message || ("HTTP " + r.status)); }
    memo.set(url, j);
    try { const s = JSON.stringify({ t: Date.now(), v: j }); if (s.length < 900000) sessionStorage.setItem(k, s); } catch {}
    return j;
  } finally { clearTimeout(tm); }
}
async function ai(op, body, timeout = 120000) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(FN, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, ...body }), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || "ai"); e.code = j.error; e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(tm); }
}
async function aiReady() {
  if (AI_READY !== null) return AI_READY;
  try { const r = await fetch(FN, { method: "GET" }); const j = await r.json(); AI_READY = !!j.ready; } catch { AI_READY = false; }
  return AI_READY;
}
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("tq_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("tq_" + k, JSON.stringify(v)); } catch {} },
};
const fmtDate = (s) => (s && s.length === 8) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : (s || "");
const title = (s) => String(s || "").toLowerCase().replace(/(^|[\s\-/(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const normAr = (s) => String(s || "").trim().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ");
const AR_N = Object.entries(D.AR).map(([k, v]) => [normAr(k), k, v]);

/* ---------- name resolution (RxNorm) ---------- */
function arLookup(q) {
  const n = normAr(q), n2 = n.replace(/^ال/, "");
  const hit = AR_N.find(([k]) => k === n || k === n2);
  return hit ? hit[2] : null;
}
async function suggest(q) {
  q = q.trim(); if (q.length < 2) return [];
  const out = [];
  if (AR_RE.test(q)) {
    const n = normAr(q), sk = (x) => x.replace(/[اوي]/g, ""), ns = sk(n);
    const seen = new Set();
    for (const [k, orig, v] of AR_N) {
      if ((k.startsWith(n) || k.includes(" " + n) || (ns.length >= 2 && sk(k).startsWith(ns))) && !seen.has(sk(k))) { seen.add(sk(k)); out.push({ label: orig.trim(), sub: v, term: v }); }
      if (out.length >= 7) break;
    }
    return out;
  }
  const j = await getJSON(`${RX}/approximateTerm.json?term=${encodeURIComponent(q)}&maxEntries=25&option=1`).catch(() => null);
  const c = j?.approximateGroup?.candidate || [];
  const seen = new Set();
  for (const x of c) {
    if (!x.name || seen.has(x.rxcui)) continue;
    if (!["RXNORM", "ATC", "DRUGBANK", "USP", "VANDF"].includes(x.source)) continue;
    if (/\[|\d/.test(x.name)) continue;
    if (/\b(Pill|Oral Product|Injectable Product|Topical Product|Inhalant Product|Ophthalmic Product|Nasal Product|Rectal Product|Otic Product|Vaginal Product|Product)\b/.test(x.name)) continue;
    seen.add(x.rxcui);
    out.push({ label: x.name.length < 60 ? x.name : x.name.slice(0, 58) + "…", sub: "", term: x.name, rxcui: x.rxcui });
    if (out.length >= 7) break;
  }
  return out;
}
async function rxProps(rxcui) {
  const j = await getJSON(`${RX}/rxcui/${rxcui}/properties.json`);
  return j?.properties || null;
}
async function rxResolveCui(rxcui) {
  const [p, rel] = await Promise.all([rxProps(rxcui), getJSON(`${RX}/rxcui/${rxcui}/related.json?tty=IN+MIN+BN`)]);
  if (!p) return null;
  const groups = rel?.relatedGroup?.conceptGroup || [];
  const pick = (t) => (groups.find((g) => g.tty === t)?.conceptProperties || []);
  let ings = pick("IN").map((c) => ({ rxcui: c.rxcui, name: c.name }));
  if (p.tty === "IN") ings = [{ rxcui: p.rxcui, name: p.name }];
  if (!ings.length && p.tty === "MIN") ings = p.name.split(" / ").map((n) => ({ rxcui: "", name: n }));
  const bn = p.tty === "BN" ? p.name : "";
  return { rxcui: p.rxcui, name: p.name, tty: p.tty, brand: bn, ings };
}
async function rxResolve(term) {
  const t = String(term).replace(/\s+and\s+/gi, " / ");
  const j = await getJSON(`${RX}/approximateTerm.json?term=${encodeURIComponent(t)}&maxEntries=6&option=1`);
  const c = j?.approximateGroup?.candidate || [];
  if (!c.length) return null;
  const top = c[0].rxcui;
  return rxResolveCui(top);
}

/* ---------- FDA labels ---------- */
const fq = (s) => `"${String(s).replace(/"/g, "")}"`;
function partsOf(term) { return term.split(/\s*,\s*|\s+AND\s+/i).filter(Boolean); }
async function genericTerm(ings) {
  if (!ings.length) return null;
  const names = ings.map((i) => i.name.toLowerCase());
  const q = names.map((n) => `openfda.substance_name:${fq(n)}`).join("+AND+");
  let j = await getJSON(`${FDA}?search=${q}&count=openfda.generic_name.exact&limit=40`).catch(() => null);
  let res = j?.results || [];
  if (!res.length) {
    const q2 = names.map((n) => `openfda.generic_name:${fq(n)}`).join("+AND+");
    j = await getJSON(`${FDA}?search=${q2}&count=openfda.generic_name.exact&limit=40`).catch(() => null);
    res = j?.results || [];
  }
  const first = (n) => n.split(/\s+/)[0];
  const fit = res.filter((r) => {
    const T = r.term.toLowerCase(); const p = partsOf(T);
    return p.length === names.length && names.every((n) => T.includes(first(n)));
  });
  return (fit[0] || null)?.term || null;
}
async function routesOf(term) {
  const j = await getJSON(`${FDA}?search=openfda.generic_name.exact:${fq(term)}&count=openfda.route.exact&limit=8`).catch(() => null);
  return (j?.results || []).map((r) => ({ route: r.term, n: r.count }));
}
const PATIENT_KEYS = ["indications_and_usage", "dosage_and_administration", "contraindications", "do_not_use", "warnings_and_cautions", "warnings", "adverse_reactions", "drug_interactions", "ask_doctor_or_pharmacist", "overdosage", "pregnancy", "pregnancy_or_breast_feeding", "stop_use", "information_for_patients", "patient_medication_information"];
function scoreLabel(L) {
  let s = 0; for (const k of PATIENT_KEYS) if (L[k]) s += 2;
  if (L.openfda?.pharm_class_epc) s += 1;
  if (L.openfda?.is_original_packager?.[0] === true || L.openfda?.is_original_packager?.[0] === "true") s += 3; // prefer the maker over repackagers
  let len = 0; for (const k of PATIENT_KEYS) if (L[k]) len += txt(L[k]).length;
  s += Math.min(2, len / 15000);
  s += Number(L.effective_time || 0) / 1e9; // newest wins ties
  return s;
}
function strengthOf(L) {
  const t = txt(L.active_ingredient);
  const m = [...t.matchAll(/(\d+(?:\.\d+)?)\s*mg\b/gi)].map((x) => x[1]);
  return [...new Set(m)].join("/");
}
async function labelsFor(term, route, strength) {
  const nIng = partsOf(term).length;
  const r = route ? `+AND+openfda.route.exact:${fq(route)}` : "";
  const j = await getJSON(`${FDA}?search=openfda.generic_name.exact:${fq(term)}${r}&sort=effective_time:desc&limit=20`);
  const L = (j?.results || []).slice();
  const byType = {}, strengths = { otc: {}, rx: {} };
  const sc = (x) => scoreLabel(x) + (strength && strengthOf(x).split("/")[0] === String(strength) ? 10 : 0);
  for (const x of L) {
    const t = (x.openfda?.product_type?.[0] || "").includes("OTC") ? "otc" : "rx";
    const st = strengthOf(x); if (st && st.split("/").length === nIng) strengths[t][st] = (strengths[t][st] || 0) + 1;
    if (!byType[t] || sc(x) > sc(byType[t])) byType[t] = x;
  }
  const order = (o) => Object.keys(o).sort((a, b) => parseFloat(a) - parseFloat(b));
  return { byType, strengths: { otc: order(strengths.otc), rx: order(strengths.rx) } };
}
async function labelById(setId) {
  const j = await getJSON(`${FDA}?search=set_id:${fq(setId)}&limit=1`, { ttl: 6 * 3600e3 });
  return j?.results?.[0] || null;
}
const txt = (v) => (Array.isArray(v) ? v.join("\n") : String(v || "")).replace(/\s+\n/g, "\n").trim();
const dailymed = (setId) => `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${encodeURIComponent(setId)}`;
function classAr(epcs) {
  const out = [];
  for (const e of epcs || []) for (const [re, , ar] of D.CLASS_TERMS) if (re.test(e) && !out.includes(ar)) out.push(ar);
  return out;
}

/* ---------- router ---------- */
const routes = { "": home, drug: drugPage, cabinet: cabinetPage, about: aboutPage };
function parseHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, qs] = h.split("?");
  const seg = path.split("/");
  return { name: seg[0] || "", arg: decodeURIComponent(seg[1] || ""), q: new URLSearchParams(qs || "") };
}
let RUN = 0;
function go() {
  const r = parseHash(); RUN++;
  stopSpeak();
  $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.r === (r.name || "home")));
  (routes[r.name] || home)(r, RUN);
  window.scrollTo({ top: 0 });
  updateCabCount();
}
addEventListener("hashchange", go);
addEventListener("scroll", () => $("#top").classList.toggle("sc", scrollY > 4), { passive: true });

/* ---------- search widget ---------- */
function searchHTML(big = true) {
  return `<div class="search" ${big ? "" : 'style="margin:0"'}>
    <form class="sbox" id="sform" autocomplete="off">
      <span class="ic">${ic("search")}</span>
      <input id="sq" type="search" placeholder="اكتب اسم الدواء… مثل: بنادول، Augmentin، metformin" aria-label="اسم الدواء" enterkeyhint="search">
      <button type="button" class="btn camb" id="camOpen" title="صوّر العلبة" aria-label="صوّر العلبة">${ic("camera")}</button>
      <button class="btn pri" type="submit">ابحث</button>
    </form>
    <div class="sugg" id="sugg" role="listbox"></div>
  </div>`;
}
function bindSearch() {
  const f = $("#sform"), q = $("#sq"), sg = $("#sugg");
  if (!f) return;
  let items = [], k = -1, tmr, seq = 0;
  const close = () => { sg.classList.remove("on"); k = -1; };
  const paint = () => {
    sg.innerHTML = items.map((it, i) => `<button type="button" role="option" data-i="${i}" class="${i === k ? "k" : ""}">
      ${ic("pill")}<span><span class="nm ${AR_RE.test(it.label) ? "" : "ltr"}">${esc(it.label)}</span>${it.sub ? `<br><span class="sub ltr">${esc(it.sub)}</span>` : ""}</span></button>`).join("");
    sg.classList.toggle("on", items.length > 0);
  };
  q.addEventListener("input", () => {
    clearTimeout(tmr);
    const v = q.value; const my = ++seq;
    tmr = setTimeout(async () => { const r = await suggest(v); if (my !== seq) return; items = r; k = -1; paint(); }, AR_RE.test(v) ? 60 : 260);
  });
  q.addEventListener("keydown", (e) => {
    if (!sg.classList.contains("on")) return;
    if (e.key === "ArrowDown") { k = Math.min(items.length - 1, k + 1); paint(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { k = Math.max(-1, k - 1); paint(); e.preventDefault(); }
    else if (e.key === "Escape") close();
  });
  sg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const it = items[+b.dataset.i]; close(); openTerm(it.term, it.label, it.rxcui); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) close(); });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (k >= 0 && items[k]) { const it = items[k]; close(); return openTerm(it.term, it.label, it.rxcui); }
    const v = q.value.trim(); if (!v) return q.focus();
    close(); openTerm(v, v);
  });
  $("#camOpen").addEventListener("click", openCam);
}
async function openTerm(term, display, rxcui) {
  let t = term;
  if (AR_RE.test(t)) { const m = arLookup(t); if (!m) return notFound(display); t = m; }
  if (rxcui) return (location.hash = `#/drug/${rxcui}?n=${encodeURIComponent(display || "")}`);
  const busy = toastBusy("جارٍ البحث…");
  try {
    const r = await rxResolve(t);
    if (!r) return notFound(display);
    location.hash = `#/drug/${r.rxcui}?n=${encodeURIComponent(display || "")}`;
  } catch { toast("تعذر الاتصال بقاعدة الأدوية، حاول مرة أخرى."); }
  finally { busy(); }
}
function toastBusy(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); return () => t.classList.remove("on"); }
function notFound(q) {
  toast(`لم نجد دواءً باسم «${q}». جرّب الاسم العلمي أو الاسم بالإنجليزية كما هو على العلبة.`);
}

/* ---------- HOME ---------- */
function home() {
  const recent = store.get("recent", []).slice(0, 6);
  app.innerHTML = `<section class="wrap hero fade">
    <span class="eyebrow">${ic("shield")} مبني على النشرات الرسمية للأدوية</span>
    <h1>اعرف دواءك <em>من مصدره الرسمي</em>، بلغة تفهمها.</h1>
    <p class="lead">اكتب اسم الدواء أو صوّر علبته، ونشرح لك نشرته الرسمية بالعربية. كل معلومة مربوطة بنصها الأصلي ومتحقق منها، وتقدر تفحص تداخلات أدوية البيت.</p>
    ${searchHTML()}
    <div class="chips">
      ${recent.length ? `<span class="lbl">بحثت مؤخراً:</span>` + recent.map((r) => `<button class="chip" data-rx="${esc(r.rxcui)}" data-n="${esc(r.n)}">${esc(r.n)}</button>`).join("")
        : `<span class="lbl">جرّب:</span>` + ["بنادول", "بروفين", "أوجمنتين", "جلوكوفاج", "كونكور", "نيكسيوم"].map((n) => `<button class="chip" data-t="${n}">${n}</button>`).join("")}
    </div>
  </section>
  <section class="wrap">
    <div class="pillars">
      <div class="pillar"><div class="pi">${ic("doc")}</div><h3>من النشرة الرسمية</h3><p>المعلومات مأخوذة من النشرات المعتمدة لدى إدارة الغذاء والدواء الأمريكية (FDA)، لا من مواقع أو منتديات.</p></div>
      <div class="pillar"><div class="pi">${ic("checkc")}</div><h3>كل جملة لها دليل</h3><p>بجانب كل معلومة زر «النشرة» يعرض النص الأصلي الذي أُخذت منه. الجملة التي لا نجد نصها في النشرة تُحذف تلقائياً.</p></div>
      <div class="pillar"><div class="pi">${ic("box")}</div><h3>خزانة أدوية البيت</h3><p>أضف أدوية البيت، ونكشف لك المادة الفعالة المكررة والتداخلات المذكورة في النشرات الرسمية.</p></div>
    </div>
    <div class="how">
      <div><h2>كيف يعمل ترياق؟</h2><p>ثلاث خطوات، وكل خطوة لها مصدر معروف تقدر تتحقق منه.</p></div>
      <div class="steps">
        <div class="step"><b>1</b><span>نتعرف على المادة الفعالة من الاسم أو من صورة العلبة، عن طريق قاموس الأدوية RxNorm.</span></div>
        <div class="step"><b>2</b><span>نجلب أحدث نشرة رسمية للمادة نفسها من قاعدة FDA، بتاريخها ورقمها.</span></div>
        <div class="step"><b>3</b><span>نكتب الشرح بالعربية، ونطابق كل جملة حرفياً مع النشرة قبل أن نعرضها.</span></div>
      </div>
    </div>
  </section>`;
  bindSearch();
  $$(".chip[data-t]").forEach((b) => b.onclick = () => openTerm(b.dataset.t, b.dataset.t));
  $$(".chip[data-rx]").forEach((b) => b.onclick = () => (location.hash = `#/drug/${b.dataset.rx}?n=${encodeURIComponent(b.dataset.n)}`));
}

/* ---------- DRUG PAGE ---------- */
const GROUPS = [
  ["uses", "دواعي الاستعمال", "target", ""],
  ["how", "طريقة الاستعمال والجرعة", "clock", ""],
  ["avoid", "لا تستخدمه إذا", "ban", "danger"],
  ["warnings", "تحذيرات مهمة", "alert", "warn"],
  ["side_serious", "أوقفه واطلب المساعدة فوراً إذا ظهر", "siren", "danger"],
  ["ask_doctor", "استشر الطبيب أو الصيدلي أولاً إذا", "chat", ""],
  ["interactions", "تداخلات مع أدوية أخرى أو أطعمة", "link", "warn"],
  ["side_common", "آثار جانبية شائعة", "pulse", ""],
  ["pregnancy", "الحمل والرضاعة", "baby", ""],
  ["special", "الأطفال وكبار السن وحالات خاصة", "users", ""],
  ["overdose", "الجرعة الزائدة", "siren", "danger"],
  ["storage", "التخزين", "temp", ""],
];
const RAW_FOR = { uses: ["indications_and_usage", "purpose"], how: ["dosage_and_administration"], avoid: ["contraindications", "do_not_use"],
  warnings: ["warnings_and_cautions", "warnings"], side_serious: ["stop_use"], ask_doctor: ["ask_doctor", "ask_doctor_or_pharmacist"],
  interactions: ["drug_interactions"], side_common: ["adverse_reactions"], pregnancy: ["pregnancy_or_breast_feeding", "pregnancy", "lactation", "nursing_mothers"],
  special: ["pediatric_use", "geriatric_use"], overdose: ["overdosage"], storage: ["storage_and_handling"] };
const secName = (k) => D.SECTIONS[k] || k.replace(/_/g, " ");

async function drugPage(r, run) {
  const rxcui = r.arg; const shown = r.q.get("n") || "";
  app.innerHTML = `<section class="wrap page">
    <div class="crumbs"><a href="#/">البحث</a> ${ic("chev")} <span>${esc(shown || "دواء")}</span></div>
    <div class="head"><div class="head-top"><div class="pill-ic">${ic("pill")}</div><div style="flex:1">
      <div class="sk" style="height:30px;width:55%"></div><div class="sk" style="height:16px;width:35%;margin-top:10px"></div></div></div>
      <ul class="prog" id="prog">
        <li class="now" data-s="1"><span class="spin"></span> التعرف على المادة الفعالة</li>
        <li data-s="2">${ic("doc")} جلب أحدث نشرة رسمية من قاعدة FDA</li>
        <li data-s="3">${ic("checkc")} كتابة الشرح العربي ومطابقة كل جملة مع النشرة</li>
      </ul></div></section>`;
  const step = (n) => $$("#prog li").forEach((li) => {
    const s = +li.dataset.s;
    li.className = s < n ? "ok" : s === n ? "now" : "";
    if (s < n) li.querySelector("svg, .spin")?.replaceWith(Object.assign(document.createElement("span"), { innerHTML: ic("check") }).firstChild);
    if (s === n && !li.querySelector(".spin")) li.querySelector("svg")?.replaceWith(Object.assign(document.createElement("span"), { className: "spin" }));
  });
  let res, term, rts, byType, L;
  try {
    res = await rxResolveCui(rxcui);
    if (run !== RUN) return;
    if (!res || !res.ings.length) return drugMissing(shown, res, "noing");
    step(2);
    term = await genericTerm(res.ings);
    if (run !== RUN) return;
    if (!term) return drugMissing(shown, res, "nolabel");
    rts = await routesOf(term);
    const want = r.q.get("r") || (rts.find((x) => x.route === "ORAL") ? "ORAL" : rts[0]?.route || "");
    const strength = r.q.get("s") || "";
    const got = await labelsFor(term, want, strength);
    byType = got.byType;
    if (run !== RUN) return;
    const t = r.q.get("t") || (byType.rx && !byType.otc ? "rx" : byType.otc && !byType.rx ? "otc" : (scoreLabel(byType.rx) >= scoreLabel(byType.otc) + 4 ? "rx" : "otc"));
    L = byType[t] || byType.rx || byType.otc;
    if (!L) return drugMissing(shown, res, "nolabel");
    const display = shown || title(res.brand || res.name);
    const rec = store.get("recent", []).filter((x) => x.rxcui !== rxcui); rec.unshift({ rxcui, n: display }); store.set("recent", rec.slice(0, 8));
    renderDrug({ res, term, rts, route: want, byType, L, display, run, strengths: got.strengths, strength });
  } catch (e) {
    console.error(e);
    if (run !== RUN) return;
    app.innerHTML = `<section class="wrap page"><div class="alert amb">${ic("alert")}<div><h4>تعذر جلب البيانات</h4><p>حدث خطأ في الاتصال بقواعد البيانات الرسمية. تأكد من الإنترنت ثم <a href="javascript:location.reload()">أعد المحاولة</a>.</p></div></div></section>`;
  }
}
function drugMissing(shown, res, why) {
  const nm = esc(shown || res?.name || "");
  const ing = res?.ings?.length ? res.ings.map((i) => i.name).join(" + ") : "";
  app.innerHTML = `<section class="wrap page fade">
    <div class="crumbs"><a href="#/">البحث</a> ${ic("chev")} <span>${nm}</span></div>
    <div class="alert blu">${ic("doc")}<div><h4>لا توجد نشرة FDA رسمية لهذا الدواء</h4>
    <p>${ing ? `المادة الفعالة: <span class="ltr">${esc(ing)}</span>. ` : ""}هذا الدواء غالباً غير مسوّق في الولايات المتحدة، فلا توجد له نشرة في قاعدة FDA. ترياق لا يعرض معلومات دوائية من غير مصدر رسمي، فراجع النشرة الموجودة داخل العبوة أو اسأل الصيدلي.</p></div></div>
    <div style="margin-top:22px">${searchHTML(false)}</div></section>`;
  bindSearch();
}

function renderDrug(ctx) {
  const { res, term, rts, route, byType, L, display } = ctx;
  const o = L.openfda || {};
  const isOtc = (o.product_type?.[0] || "").includes("OTC");
  const epc = o.pharm_class_epc || [];
  const cAr = classAr(epc);
  const inCab = store.get("cab", []).some((m) => m.setId === L.set_id);
  const typeKey = isOtc ? "otc" : "rx";
  const variantBtns = [
    ...rts.slice(0, 6).map((x) => `<button data-route="${esc(x.route)}" class="${x.route === route ? "on" : ""}">${esc(D.ROUTE_AR[x.route] || title(x.route))}</button>`),
  ].join("");
  const st = strengthOf(L);
  const sList = (ctx.strengths?.[isOtc ? "otc" : "rx"] || []);
  const base = `#/drug/${res.rxcui}?n=${encodeURIComponent(display)}&r=${encodeURIComponent(route)}&t=${isOtc ? "otc" : "rx"}`;
  const strBtns = (isOtc && sList.length > 1) ? `<span style="margin-inline-start:10px">التركيز:</span>` + sList.slice(0, 6).map((x) => `<button data-href="${base}&s=${encodeURIComponent(x.split("/")[0])}" class="${x === st ? "on" : ""}"><span class="ltr">${esc(x)}</span> ملغ</button>`).join("") : "";
  const typeBtns = (byType.rx && byType.otc) ? `<span style="margin-inline-start:10px">النوع:</span>
      <button data-type="otc" class="${typeKey === "otc" ? "on" : ""}">بدون وصفة</button><button data-type="rx" class="${typeKey === "rx" ? "on" : ""}">بوصفة طبية</button>` : "";
  app.innerHTML = `<section class="wrap page fade" id="drug">
    <div class="crumbs"><a href="#/">البحث</a> ${ic("chev")} <span>${esc(display)}</span></div>
    <div class="head">
      <div class="head-top"><div class="pill-ic">${ic("pill")}</div><div style="flex:1;min-width:0">
        <h1 id="dName">${esc(display)}</h1>
        <div class="en ltr" style="text-align:right">${esc(title(term))}${res.brand ? ` · ${esc(res.brand)}` : ""}</div>
        <div class="badges">
          ${res.ings.map((i) => `<span class="badge ing ltr">${esc(title(i.name))}</span>`).join("")}
          <span class="badge ${isOtc ? "otc" : "rx"}">${isOtc ? "يصرف بدون وصفة (في أمريكا)" : "يصرف بوصفة طبية"}</span>
          ${route ? `<span class="badge">${esc(D.ROUTE_AR[route] || title(route))}</span>` : ""}
          ${cAr.map((c) => `<span class="badge">${esc(c)}</span>`).join("")}
        </div>
      </div></div>
      <p class="summary" id="dSum" style="display:none"></p>
      <div class="acts">
        <button class="btn ${inCab ? "sec added" : "pri"}" id="aCab">${ic(inCab ? "check" : "plus")} ${inCab ? "في خزانتي" : "أضف إلى خزانتي"}</button>
        <button class="btn sec" id="aSpeak">${ic("sound")} اقرأ لي</button>
        <button class="btn sec" id="aShare">${ic("share")} مشاركة</button>
        <button class="btn ghost" id="aPrint">${ic("print")} طباعة</button>
      </div>
    </div>
    <div class="source">
      <div class="si">${ic("doc")}</div>
      <div><b>المصدر: النشرة الرسمية المعتمدة لدى FDA</b>
        <span><span class="ltr">${esc(title(o.brand_name?.[0] || term))}</span> — <span class="ltr">${esc(o.manufacturer_name?.[0] || "")}</span> · تاريخ النسخة <span class="ltr">${fmtDate(L.effective_time)}</span> ·
        <a href="${dailymed(L.set_id)}" target="_blank" rel="noopener">افتحها في DailyMed ↗</a></span></div>
      <span class="vchip" id="vchip" style="display:none"></span>
    </div>
    ${(rts.length > 1 || typeBtns || strBtns) ? `<div class="variants"><span>الشكل:</span>${variantBtns}${typeBtns}${strBtns}</div>` : ""}
    ${isOtc && st ? `<div class="alert blu" style="padding:12px 16px">${ic("pill")}<p>الجرعات في هذه النشرة لمنتج تركيزه <b class="ltr">${esc(st)} mg</b> في القرص أو الجرعة الواحدة. تأكد أن تركيز دوائك هو نفسه، وإذا كان مختلفاً اختر التركيز الصحيح من الأعلى.</p></div>` : ""}
    ${L.boxed_warning ? `<div class="alert red" id="boxed">${ic("alert")}<div><h4>تحذير مؤطّر من FDA (أعلى درجات التحذير)</h4><div id="boxedBody"><p class="ltr" style="text-align:left">${esc(txt(L.boxed_warning).slice(0, 700))}${txt(L.boxed_warning).length > 700 ? "…" : ""}</p></div></div></div>` : ""}
    <div id="aiZone"><div class="loading-ai"><span class="spin"></span><div>نكتب الشرح العربي ونطابق كل جملة مع نص النشرة… <span style="color:var(--mute)">(أول مرة قد تستغرق حتى دقيقة، وبعدها يفتح فوراً)</span></div></div></div>
    <div class="ask" id="ask">
      <h3>${ic("chat")} اسأل عن هذا الدواء</h3>
      <p class="d">نجيبك من النشرة الرسمية فقط، ومع الإجابة النص الذي اعتمدنا عليه. إذا لم تذكر النشرة الجواب نقول لك ذلك بوضوح.</p>
      <form class="askrow" id="askF"><input id="askQ" maxlength="300" placeholder="مثلاً: هل آخذه قبل الأكل أو بعده؟"><button class="btn pri">اسأل</button></form>
      <div class="chips">${["هل آخذه قبل الأكل أو بعده؟", "هل يسبب النعاس؟", "هل هو آمن أثناء الحمل؟", "ماذا أفعل إذا نسيت جرعة؟", "ما أقصى جرعة في اليوم؟"].map((q) => `<button class="chip" type="button">${q}</button>`).join("")}</div>
      <div id="askOut"></div>
    </div>
    <h2 class="h2">${ic("layers")} النص الأصلي للنشرة</h2><p>كما نشرته FDA، بدون أي تعديل. مفيد للصيدلي أو الطبيب، أو إذا حاب تتأكد بنفسك.</p>
    <div class="raw" id="raw">${D.SECTION_ORDER.filter((k) => L[k]).map((k) => `<details class="rs" id="raw-${k}"><summary>${esc(secName(k))} <small>${k.replace(/_/g, " ")}</small></summary><div class="body">${esc(txt(L[k]))}</div></details>`).join("")}</div>
    <div class="note">${ic("alert")}<div>هذه النشرة لمنتج مسجّل في الولايات المتحدة ويحتوي على المادة الفعالة نفسها. قد يختلف التركيز أو الشكل أو الاسم التجاري في عُمان، لذلك اتبع وصفة طبيبك ونشرة العبوة التي معك، واسأل الصيدلي عند أي شك.</div></div>
  </section>`;

  // variant switches
  $$(".variants button[data-route]").forEach((b) => b.onclick = () => (location.hash = `#/drug/${res.rxcui}?n=${encodeURIComponent(display)}&r=${encodeURIComponent(b.dataset.route)}`));
  $$(".variants button[data-href]").forEach((b) => b.onclick = () => (location.hash = b.dataset.href));
  $$(".variants button[data-type]").forEach((b) => b.onclick = () => (location.hash = `#/drug/${res.rxcui}?n=${encodeURIComponent(display)}&r=${encodeURIComponent(route)}&t=${b.dataset.type}`));
  // actions
  $("#aCab").onclick = () => {
    const cab = store.get("cab", []);
    if (cab.some((m) => m.setId === L.set_id)) { location.hash = "#/cabinet"; return; }
    cab.push({ setId: L.set_id, rxcui: res.rxcui, name: AR_RE.test(display) ? display : (ctx.nameAr || display), en: title(term), ings: res.ings.map((i) => i.name.toLowerCase()), epc, route, otc: isOtc, at: Date.now() });
    store.set("cab", cab); updateCabCount();
    const b = $("#aCab"); b.className = "btn sec added"; b.innerHTML = `${ic("check")} في خزانتي`;
    toast(cab.length > 1 ? "أُضيف إلى خزانتك. افتح «خزانتي» لفحص التداخلات." : "أُضيف إلى خزانتك.");
  };
  $("#aShare").onclick = async () => {
    const url = location.href;
    if (navigator.share) { try { await navigator.share({ title: `${display} — ترياق`, text: `شرح ${display} من النشرة الرسمية`, url }); } catch {} }
    else { try { await navigator.clipboard.writeText(url); toast("تم نسخ الرابط"); } catch { toast(url); } }
  };
  $("#aPrint").onclick = () => print();
  $("#aSpeak").onclick = () => speak(ctx);
  // ask
  const askF = $("#askF");
  askF.onsubmit = (e) => { e.preventDefault(); doAsk(L.set_id, $("#askQ").value.trim()); };
  $$("#ask .chip").forEach((c) => c.onclick = () => { $("#askQ").value = c.textContent; doAsk(L.set_id, c.textContent); });
  // explain
  loadExplain(ctx);
}

function citeBtn(b, i) {
  return `<button class="cite" data-q="${i}" aria-expanded="false" title="عرض النص الأصلي">${ic("quote")}النشرة</button>`;
}
function quoteBox(b, i) {
  return `<div class="quote" id="q${i}"><div class="qh"><span>من قسم: <b>${esc(secName(b.s))}</b></span><a href="#raw-${b.s}" data-raw="${b.s}">اقرأ القسم كاملاً</a></div><div class="qt">“<mark>${esc(b.q)}</mark>”</div></div>`;
}
function bindCites(root) {
  root.addEventListener("click", (e) => {
    const c = e.target.closest(".cite");
    if (c) { const q = $("#q" + c.dataset.q, root); const on = !q.classList.contains("on"); q.classList.toggle("on", on); c.classList.toggle("on", on); c.setAttribute("aria-expanded", on); return; }
    const a = e.target.closest("a[data-raw]");
    if (a) { e.preventDefault(); const d = $("#raw-" + a.dataset.raw); if (d) { d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); } }
  });
}
let QI = 0;
function bulletsHTML(list) {
  return `<ul class="pts">${list.map((b) => { const i = ++QI; return `<li>${esc(b.t)}${citeBtn(b, i)}${quoteBox(b, i)}</li>`; }).join("")}</ul>`;
}

async function loadExplain(ctx) {
  const { L, run } = ctx;
  const zone = $("#aiZone");
  const ready = await aiReady();
  if (run !== RUN) return;
  if (!ready) return rawFallback(ctx, "notready");
  try {
    const r = await ai("explain", { set_id: L.set_id }, 150000);
    if (run !== RUN) return;
    if (!r.ok || !r.verified) return rawFallback(ctx, "fail");
    for (const g of Object.keys(r.groups || {})) r.groups[g] = (r.groups[g] || []).filter((b) => okTxt(b.t));
    if (r.summary && !okTxt(r.summary.t)) r.summary = null;
    ctx.explain = r;
    if (r.name_ar) {
      ctx.nameAr = r.name_ar;
      if (!AR_RE.test(ctx.display)) { $("#dName").textContent = r.name_ar; $(".crumbs span:last-child").textContent = r.name_ar; }
    }
    if (r.summary) { const s = $("#dSum"); s.style.display = ""; QI++; s.innerHTML = `${esc(r.summary.t)}${citeBtn(r.summary, QI)}${quoteBox(r.summary, QI)}`; bindCites(s); }
    const vc = $("#vchip"); vc.style.display = ""; vc.innerHTML = `${ic("checkc")} ${r.verified} معلومة مطابقة لنص النشرة`;
    vc.title = r.dropped ? `حُذفت ${r.dropped} جملة لم نجد نصها في النشرة` : "";
    // boxed warning in Arabic if available
    const boxedPts = Object.values(r.groups).flat().filter((b) => b.s === "boxed_warning");
    if (boxedPts.length && $("#boxedBody")) { $("#boxedBody").innerHTML = bulletsHTML(boxedPts); bindCites($("#boxed")); }
    const card = ([g, t, icon, tone]) => `<div class="sec ${tone}"><h3><span class="hi">${ic(icon)}</span>${t}</h3>${bulletsHTML(r.groups[g])}</div>`;
    const has = GROUPS.filter(([g]) => r.groups[g]?.length);
    const top = has.filter(([g]) => g === "uses" || g === "how");
    const rest = has.filter(([g]) => g !== "uses" && g !== "how");
    zone.innerHTML = `<div class="fade">${top.map(card).join("")}<div class="cols">${rest.map(card).join("")}</div></div>`;
    bindCites(zone);
  } catch (e) {
    if (run !== RUN) return;
    console.error("explain", e);
    rawFallback(ctx, e.code === "rate" ? "rate" : "fail");
  }
}
function rawFallback(ctx, why) {
  const { L } = ctx;
  const msg = why === "rate" ? "وصلت إلى الحد المسموح من الطلبات حالياً، حاول بعد قليل."
    : why === "notready" ? "الشرح العربي غير مفعّل حالياً." : "تعذر إنشاء الشرح العربي هذه المرة.";
  const cards = GROUPS.map(([g, t, icon, tone]) => {
    const keys = (RAW_FOR[g] || []).filter((k) => L[k]);
    if (!keys.length) return "";
    const body = keys.map((k) => txt(L[k])).join("\n\n");
    const short = body.length > 900 ? body.slice(0, 900) + "…" : body;
    return `<div class="sec ${tone}"><h3><span class="hi">${ic(icon)}</span>${t}<small>نص النشرة الأصلي</small></h3><div class="ltr" style="text-align:left;font-size:14.5px;line-height:1.7;color:var(--ink2);white-space:pre-line">${esc(short)}</div>
      ${body.length > 900 ? `<a href="#raw-${keys[0]}" data-raw="${keys[0]}" style="font-size:14px">اقرأ القسم كاملاً</a>` : ""}</div>`;
  }).join("");
  $("#aiZone").innerHTML = `<div class="alert amb">${ic("alert")}<div><h4>${msg}</h4><p>نعرض لك أدناه النص الرسمي للنشرة كما هو، مرتباً حسب الموضوع.</p></div></div><div class="grid">${cards}</div>`;
  bindCites($("#aiZone"));
  $("#ask").style.display = why === "notready" ? "none" : "";
}

async function doAsk(setId, q) {
  const out = $("#askOut");
  if (!q || q.length < 3) return $("#askQ").focus();
  out.innerHTML = `<div class="loading-ai"><span class="spin"></span>نبحث في النشرة الرسمية…</div>`;
  try {
    const r = await ai("ask", { set_id: setId, q }, 90000);
    if (!okTxt(r.answer_ar)) { r.answered = false; r.answer_ar = "تعذرت صياغة إجابة واضحة الآن. حاول إعادة صياغة السؤال، أو اسأل الصيدلي."; r.cites = []; }
    const cites = (r.cites || []).map((c) => { const i = ++QI; return `${citeBtn(c, i)}${quoteBox(c, i)}`; }).join("");
    out.innerHTML = `<div class="ans ${r.answered ? "" : "no"} fade"><div class="aq">${esc(q)}</div><div>${esc(r.answer_ar)}</div>${cites ? `<div style="margin-top:8px">${cites}</div>` : ""}</div>`;
    bindCites(out);
  } catch (e) {
    out.innerHTML = `<div class="ans no">${e.code === "rate" ? "وصلت إلى الحد المسموح من الأسئلة حالياً، حاول بعد قليل." : "تعذرت الإجابة الآن، حاول مرة أخرى."}</div>`;
  }
}

/* ---------- speech ---------- */
function stopSpeak() { try { speechSynthesis.cancel(); } catch {} }
function speak(ctx) {
  if (!("speechSynthesis" in window)) return toast("المتصفح لا يدعم القراءة الصوتية.");
  if (speechSynthesis.speaking) { stopSpeak(); return; }
  const r = ctx.explain;
  if (!r) return toast("انتظر حتى يكتمل الشرح العربي.");
  const parts = [ctx.nameAr || ctx.display];
  if (r.summary) parts.push(r.summary.t);
  for (const [g, t] of GROUPS) { const l = r.groups[g]; if (l?.length && ["uses", "how", "avoid", "warnings", "side_serious"].includes(g)) parts.push(t + ". " + l.map((b) => b.t).join(". ")); }
  const u = new SpeechSynthesisUtterance(parts.join(". "));
  u.lang = "ar-SA"; u.rate = 0.95;
  const v = speechSynthesis.getVoices().find((x) => /^ar/i.test(x.lang));
  if (v) u.voice = v; else if (!speechSynthesis.getVoices().length) {} else return toast("لا يوجد صوت عربي في هذا الجهاز.");
  speechSynthesis.speak(u);
  toast("اضغط «اقرأ لي» مرة أخرى للإيقاف");
}

/* ---------- CABINET ---------- */
function updateCabCount() { const n = store.get("cab", []).length; $("#cabCnt").textContent = n ? n : ""; }
function cabinetPage(r, run) {
  const cab = store.get("cab", []);
  app.innerHTML = `<section class="wrap page fade">
    <div class="cab-head"><div><h1>خزانتي</h1><p>أضف الأدوية الموجودة في بيتك أو التي تأخذها، ونفحص لك تداخلاتها من النشرات الرسمية.</p></div></div>
    <div style="margin-top:18px">${searchHTML(false)}</div>
    <div class="meds">${cab.map((m, i) => `<div class="med"><div class="mi">${ic("pill")}</div><div style="min-width:0"><a href="#/drug/${esc(m.rxcui)}?n=${encodeURIComponent(m.name)}${m.route ? `&r=${encodeURIComponent(m.route)}` : ""}"><b>${esc(m.name)}</b><small class="ltr" style="text-align:right">${esc(m.ings.map(title).join(" + "))}</small></a></div><button class="x" data-i="${i}" aria-label="إزالة">${ic("x")}</button></div>`).join("")}
      <button class="addmed" id="addMed">${ic("plus")} أضف دواء</button></div>
    <div id="ix"></div>
    <div class="note">${ic("shield")}<div>نفحص ثلاثة أشياء: <b>المادة الفعالة المكررة</b> (مثل دواءين فيهما باراسيتامول)، و<b>الأدوية من الفئة نفسها</b>، و<b>التداخلات التي تذكرها النشرات الرسمية</b> صراحةً. إذا لم يظهر تنبيه فهذا لا يعني أن الجمع آمن بالتأكيد، فاعرض قائمتك على الصيدلي دائماً.</div></div>
  </section>`;
  bindSearch();
  $("#addMed").onclick = () => { $("#sq").focus(); };
  $$(".med .x").forEach((b) => b.onclick = () => { const c = store.get("cab", []); c.splice(+b.dataset.i, 1); store.set("cab", c); go(); });
  if (cab.length >= 2) runInteractions(cab, run);
  else $("#ix").innerHTML = cab.length ? `<div class="verdict ok"><div class="vi">${ic("box")}</div><div><h3>أضف دواءً آخر لبدء الفحص</h3><p>الفحص يحتاج دواءين على الأقل.</p></div></div>`
    : `<div class="verdict ok" style="background:#fff;border-color:var(--line);color:var(--ink2)"><div class="vi" style="background:var(--pri-soft);color:var(--pri)">${ic("box")}</div><div><h3>خزانتك فارغة</h3><p>ابحث عن دواء ثم اضغط «أضف إلى خزانتي».</p></div></div>`;
}

const CUE = /\b(with|concomitant|concurrent|combination|together|taking|other|use of|coadministration|co-administration|interact|avoid|do not use|in patients receiving|in patients taking)\b/i;
function sentencesAround(text, re) {
  const out = [];
  const flat = text.replace(/\s+/g, " ");
  const sents = flat.split(/(?<=[.!?])\s+(?=[A-Z(•\-\d])|\s*•\s*/);
  let pos = 0;
  for (const s of sents) {
    const at = flat.indexOf(s, pos); if (at >= 0) pos = at + s.length;
    if (re.test(s)) {
      let q = s.trim();
      // keep the table caption (e.g. "Table 4: Drugs that Can Increase the Risk of Bleeding") — it carries the meaning
      const before = flat.slice(Math.max(0, at - 2500), Math.max(0, at) + 1);
      const caps = [...before.matchAll(/Table \d+:\s*([^.:]{8,90}?)(?=\s+(?:Drug Class|Class|Specific Drugs|Drug\(s\)|Drug Name|Examples)\b|\.)/g)];
      const cap = caps.length ? caps[caps.length - 1][0].trim() : "";
      if (q.length > 460) {
        const m = q.search(re);
        let a = Math.max(0, m - 200), b = Math.min(q.length, m + 240);
        if (a > 0) { const sp = q.indexOf(" ", a); a = sp > 0 && sp < m ? sp + 1 : a; }
        if (b < q.length) { const sp = q.lastIndexOf(" ", b); b = sp > m + 20 ? sp : b; }
        q = (a > 0 ? "… " : "") + q.slice(a, b) + (b < q.length ? " …" : "");
      }
      if (cap && !q.includes(cap)) q = `[${cap}] ${q}`;
      out.push(q);
    }
    re.lastIndex = 0;
  }
  return out;
}
function termRe(terms) {
  const ac = terms.filter((t) => /^[A-Z0-9]+s?$/.test(t)), wd = terms.filter((t) => !/^[A-Z0-9]+s?$/.test(t));
  const e = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = [];
  if (wd.length) parts.push(new RegExp(`(?:^|[^A-Za-z])(?:${wd.map(e).join("|")})(?![A-Za-z])`, "i"));
  if (ac.length) parts.push(new RegExp(`(?:^|[^A-Za-z])(?:${ac.map(e).join("|")})(?![A-Za-z])`));
  return parts;
}
function classesOf(m) {
  const out = [];
  for (const [re, terms, ar] of D.CLASS_TERMS) if ((m.epc || []).some((e) => re.test(e))) out.push({ re: String(re), terms, ar });
  return out;
}
function ingTerms(m) {
  const t = new Set();
  for (const n of m.ings) { t.add(n); const f = n.split(/\s+/)[0]; if (f.length > 4) t.add(f); }
  return [...t];
}
function findInLabel(L, regs, needCue) {
  const ev = [];
  for (const [key, w] of D.IX_SECTIONS) {
    const t = txt(L[key]); if (!t) continue;
    for (const re of regs) {
      for (const s of sentencesAround(t, re)) {
        if (needCue && !CUE.test(s)) continue;
        if (!ev.some((e) => e.quote === s)) ev.push({ section: key, w, quote: s });
      }
    }
  }
  return ev.sort((a, b) => b.w - a.w).slice(0, 3);
}
async function runInteractions(cab, run) {
  const ix = $("#ix");
  ix.innerHTML = `<div class="loading-ai"><span class="spin"></span>نفحص ${cab.length} أدوية في النشرات الرسمية…</div>`;
  const labels = await Promise.all(cab.map((m) => labelById(m.setId).catch(() => null)));
  if (run !== RUN) return;
  const finds = [];
  for (let i = 0; i < cab.length; i++) for (let j = i + 1; j < cab.length; j++) {
    const A = cab[i], B = cab[j], LA = labels[i], LB = labels[j];
    const id = `${i}-${j}`;
    const shared = A.ings.filter((x) => B.ings.includes(x));
    if (shared.length) finds.push({ id: id + "d", kind: "dup_ingredient", a: A, b: B, sev: "high", w: 9, shared,
      title: `المادة الفعالة نفسها في الدواءين: ${shared.map(title).join("، ")}`,
      explain: "الدواءان يحتويان على المادة الفعالة نفسها، وأخذهما معاً يعني أخذ جرعة مضاعفة قد تتجاوز الحد الآمن.",
      advice: "لا تأخذهما معاً إلا بتوجيه من الطبيب أو الصيدلي.", evidence: [] });
    const cA = classesOf(A), cB = classesOf(B);
    const sharedC = cA.filter((c) => cB.some((d) => d.re === c.re));
    for (const c of sharedC) {
      if (shared.length) continue;
      const ev = [];
      if (LA) ev.push(...findInLabel(LA, termRe(c.terms), true).map((e) => ({ ...e, of: A.name })));
      if (LB) ev.push(...findInLabel(LB, termRe(c.terms), true).map((e) => ({ ...e, of: B.name })));
      finds.push({ id: id + "c" + finds.length, kind: "dup_class", a: A, b: B, sev: "moderate", w: 6, title: `دواءان من الفئة نفسها: ${c.ar}`,
        explain: "الدواءان من فئة دوائية واحدة، والجمع بينهما قد يضاعف التأثير والآثار الجانبية.", advice: "اسأل الصيدلي قبل أخذهما معاً.", evidence: ev.slice(0, 3) });
    }
    // label-mentioned interactions (both directions)
    const ev = [];
    const look = (LX, X, Y) => {
      if (!LX) return;
      const own = new Set(classesOf(X).map((c) => c.re));
      const regsI = termRe(ingTerms(Y).filter((t) => !X.ings.includes(t)));
      ev.push(...findInLabel(LX, regsI, false).map((e) => ({ ...e, of: X.name })));
      const ct = classesOf(Y).filter((c) => !own.has(c.re)).flatMap((c) => c.terms);
      if (ct.length) ev.push(...findInLabel(LX, termRe(ct), true).map((e) => ({ ...e, of: X.name })));
    };
    look(LA, A, B); look(LB, B, A);
    if (ev.length) {
      ev.sort((a, b) => b.w - a.w);
      const w = ev[0].w;
      finds.push({ id: id + "l", kind: "label", a: A, b: B, sev: w >= 3 ? "high" : w === 2 ? "moderate" : "low", w: w + 2,
        title: w >= 3 ? "النشرة تحذّر من هذا الجمع" : w === 2 ? "النشرة تذكر تداخلاً بين الدواءين" : "النشرة تذكر هذا الجمع ضمن التحذيرات",
        explain: "", advice: "اعرض الجمع على الصيدلي أو الطبيب.", evidence: ev.slice(0, 3) });
    }
  }
  finds.sort((a, b) => b.w - a.w);
  paintFinds(finds, cab);
  if (!finds.length || !(await aiReady())) return;
  // AI explanation of the evidence (cached per medicine set)
  const sig = cab.map((m) => m.setId).sort().join(",") + ":" + finds.map((f) => f.id).join(",");
  let enr = store.get("ixcache", {})[sig];
  if (!enr) {
    try {
      const r = await ai("interact", { items: finds.map((f) => ({ id: f.id, kind: f.kind, a: `${f.a.name} (${f.a.ings.join(" + ")})`, b: `${f.b.name} (${f.b.ings.join(" + ")})`,
        evidence: f.evidence.map((e) => ({ label_of: e.of, section: e.section, quote: e.quote })) })) }, 120000);
      enr = r.items || [];
      const c = store.get("ixcache", {}); c[sig] = enr; const ks = Object.keys(c); if (ks.length > 20) delete c[ks[0]]; store.set("ixcache", c);
    } catch { return; }
  }
  if (run !== RUN) return;
  for (const it of enr) {
    const f = finds.find((x) => x.id === it.id); if (!f) continue;
    if (f.kind !== "dup_ingredient") f.sev = it.severity;
    const clean = okTxt(it.title_ar) && okTxt(it.explain_ar) && okTxt(it.advice_ar);
    if (clean) { f.title = it.title_ar; f.explain = it.explain_ar; f.advice = it.advice_ar; }
  }
  const rank = { high: 3, moderate: 2, low: 1, info: 0 };
  finds.sort((a, b) => rank[b.sev] - rank[a.sev] || b.w - a.w);
  paintFinds(finds, cab);
}
function paintFinds(finds, cab) {
  const ix = $("#ix");
  const hi = finds.filter((f) => f.sev === "high").length, mo = finds.filter((f) => f.sev === "moderate").length;
  const pairs = cab.length * (cab.length - 1) / 2;
  const v = !finds.length
    ? `<div class="verdict ok fade"><div class="vi">${ic("checkc")}</div><div><h3>لم نجد تنبيهات بين ${cab.length} أدوية (${pairs} ${pairs === 1 ? "تركيبة" : "تركيبات"})</h3><p>لا توجد مادة مكررة، ولا تذكر النشرات الرسمية تداخلاً بينها. هذا لا يعني أن الجمع آمن بالتأكيد، فاسأل الصيدلي.</p></div></div>`
    : `<div class="verdict ${hi ? "high" : mo ? "mod" : "ok"} fade"><div class="vi">${ic(hi ? "alert" : "doc")}</div><div><h3>${hi ? `${hi} ${hi === 1 ? "تنبيه مهم" : "تنبيهات مهمة"}` : `${finds.length} ${finds.length === 1 ? "ملاحظة" : "ملاحظات"}`} في خزانتك</h3><p>راجعها مع الصيدلي أو الطبيب. لا توقف دواءً موصوفاً لك من نفسك.</p></div></div>`;
  const SEV = { high: "مهم", moderate: "متوسط", low: "بسيط", info: "للعلم" };
  ix.innerHTML = v + finds.map((f) => {
    const evs = f.evidence.map((e) => `<div class="quote"><div class="qh"><span>نشرة <b>${esc(e.of)}</b> — قسم ${esc(secName(e.section))}</span></div><div class="qt">“${esc(e.quote)}”</div></div>`).join("");
    return `<div class="find fade"><div class="find-top"><span class="sev ${f.sev}">${SEV[f.sev]}</span><h4>${esc(f.title)}</h4></div>
      <div class="pair"><span>${esc(f.a.name)}</span>+<span>${esc(f.b.name)}</span></div>
      ${f.explain ? `<p class="ex">${esc(f.explain)}</p>` : ""}
      ${f.advice ? `<p class="adv">${ic("chat")}<span>${esc(f.advice)}</span></p>` : ""}
      ${evs ? `<div class="ev"><div style="font-size:13px;color:var(--mute)">الدليل من النص الرسمي:</div>${evs}</div>` : ""}</div>`;
  }).join("");
}

/* ---------- ABOUT ---------- */
function aboutPage() {
  app.innerHTML = `<section class="wrap page fade"><div class="prose">
    <h1>من أين تأتي المعلومات؟</h1>
    <p>ترياق لا يكتب أي معلومة دوائية من غير مصدر. كل ما تراه مأخوذ من مصادر حكومية رسمية، ويمكنك الرجوع إلى نصه الأصلي بضغطة.</p>
    <div class="srcs">
      <a href="https://open.fda.gov/apis/drug/label/" target="_blank" rel="noopener">${ic("doc")}<div><b>نشرات الأدوية الرسمية — openFDA</b><span>النشرات المعتمدة (Structured Product Labeling) التي تقدمها الشركات لإدارة الغذاء والدواء الأمريكية، وتُحدَّث يومياً.</span></div></a>
      <a href="https://dailymed.nlm.nih.gov/" target="_blank" rel="noopener">${ic("link")}<div><b>DailyMed — المكتبة الوطنية الأمريكية للطب</b><span>لكل نشرة نعرض رابطها في DailyMed لتقرأها كاملة كما نُشرت.</span></div></a>
      <a href="https://lhncbc.nlm.nih.gov/RxNav/" target="_blank" rel="noopener">${ic("pill")}<div><b>قاموس الأدوية RxNorm</b><span>يربط الأسماء التجارية حول العالم (مثل بنادول وأوجمنتين) بالمادة الفعالة الصحيحة.</span></div></a>
    </div>
    <h2>كيف نضمن الدقة؟</h2>
    <ul>
      <li><b>المطابقة الحرفية:</b> مع كل جملة عربية نحفظ النص الإنجليزي الذي أُخذت منه، ونتحقق آلياً من وجوده حرفياً في النشرة. الجملة التي لا نجد نصها تُحذف قبل أن تصل إليك.</li>
      <li><b>لا جرعات مخصصة:</b> ننقل الجرعة كما كتبتها النشرة لكل فئة عمرية، ولا نحسب جرعة لشخص بعينه.</li>
      <li><b>الإجابة على الأسئلة من النشرة فقط:</b> إذا لم تذكر النشرة الجواب نقول ذلك صراحة ولا نخمّن.</li>
      <li><b>التداخلات بالدليل:</b> كشف المادة المكررة والتداخلات يتم بالبحث في نص النشرات نفسه، ونعرض الجملة الرسمية كدليل.</li>
      <li><b>تاريخ ومصدر ظاهر:</b> لكل دواء نعرض الشركة المصنّعة وتاريخ نسخة النشرة ورابطها.</li>
    </ul>
    <h2>حدود يجب أن تعرفها</h2>
    <ul>
      <li>النشرات أمريكية. التراكيز والأسماء التجارية في عُمان والخليج قد تختلف، ونشرة العبوة التي معك هي المرجع لمنتجك.</li>
      <li>الأدوية غير المسوّقة في الولايات المتحدة لا توجد لها نشرة FDA، ولن نعرض عنها معلومات من مصدر غير رسمي.</li>
      <li>عدم ظهور تداخل لا يعني أن الجمع آمن. ترياق أداة توعوية، والقرار للطبيب والصيدلي.</li>
    </ul>
    <h2>الخصوصية</h2>
    <p>خزانتك وسجل بحثك محفوظان في جهازك فقط. صور العلب تُرسل للقراءة ثم تُهمل، ولا نحفظها.</p>
  </div></section>`;
}

/* ---------- CAMERA ---------- */
let camImgs = [];
function openCam() {
  camImgs = []; $("#camThumbs").innerHTML = ""; $("#camRes").innerHTML = ""; $("#camGo").disabled = true;
  $("#cam").classList.add("on");
}
function closeCam() { $("#cam").classList.remove("on"); }
$("#cam").addEventListener("click", (e) => { if (e.target.id === "cam" || e.target.closest("[data-close]")) closeCam(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") closeCam(); });
async function shrink(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  let w, h, src;
  if (bmp) { w = bmp.width; h = bmp.height; src = bmp; }
  else { const img = new Image(); img.src = URL.createObjectURL(file); await img.decode(); w = img.naturalWidth; h = img.naturalHeight; src = img; }
  const s = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.86);
  return { mime: "image/jpeg", data: url.split(",")[1], url };
}
$("#camIn").addEventListener("change", async (e) => {
  for (const f of [...e.target.files].slice(0, 3 - camImgs.length)) { try { camImgs.push(await shrink(f)); } catch {} }
  e.target.value = "";
  paintThumbs();
});
function paintThumbs() {
  $("#camThumbs").innerHTML = camImgs.map((im, i) => `<div><img src="${im.url}" alt=""><button data-i="${i}" aria-label="حذف">×</button></div>`).join("");
  $$("#camThumbs button").forEach((b) => b.onclick = () => { camImgs.splice(+b.dataset.i, 1); paintThumbs(); });
  $("#camGo").disabled = !camImgs.length;
  $("#camDrop").style.display = camImgs.length >= 3 ? "none" : "";
}
$("#camGo").addEventListener("click", async () => {
  const out = $("#camRes"); const btn = $("#camGo");
  if (!(await aiReady())) { out.innerHTML = `<div class="alert amb">${ic("alert")}<div><p>قراءة الصور غير مفعّلة حالياً. اكتب اسم الدواء كما هو على العلبة.</p></div></div>`; return; }
  btn.disabled = true; out.innerHTML = `<div class="loading-ai"><span class="spin"></span>نقرأ المكتوب على العلبة…</div>`;
  try {
    const r = await ai("read_box", { images: camImgs.map(({ mime, data }) => ({ mime, data })) }, 90000);
    if (!r.is_medicine || (!r.brand && !r.ingredients.length)) {
      out.innerHTML = `<div class="alert amb">${ic("alert")}<div><p>${esc(r.note_ar || "لم نتمكن من قراءة اسم دواء في الصورة. صوّر الواجهة التي فيها الاسم بإضاءة جيدة.")}</p></div></div>`;
      btn.disabled = false; return;
    }
    const ingTxt = r.ingredients.map((i) => `${i.name}${i.strength ? " " + i.strength : ""}`).join(" + ");
    out.innerHTML = `<div class="readres fade"><div style="font-size:13px;color:var(--mute)">قرأنا على العلبة:</div>
      <div class="rr-n ltr" style="text-align:right">${esc(r.brand || ingTxt)}</div>
      ${ingTxt ? `<div class="ltr" style="text-align:right;color:var(--ink2)">${esc(ingTxt)}</div>` : ""}
      <div class="conf">درجة الوضوح: ${r.confidence}%${r.note_ar ? " · " + esc(r.note_ar) : ""}</div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn pri" id="rrGo">${ic("check")} صحيح، اعرض الدواء</button><button class="btn sec" id="rrEdit">لا، سأكتب الاسم</button></div></div>`;
    $("#rrEdit").onclick = () => { closeCam(); const q = $("#sq"); if (q) { q.value = r.brand || ""; q.focus(); } };
    $("#rrGo").onclick = async () => {
      $("#rrGo").disabled = true;
      // prefer the printed ingredients (most reliable), else the brand
      const term = r.ingredients.length ? r.ingredients.map((i) => i.name).join(" / ") : r.brand;
      let res = await rxResolve(term).catch(() => null);
      if (!res && r.brand) res = await rxResolve(r.brand).catch(() => null);
      closeCam();
      if (!res) return notFound(r.brand || term);
      const route = D.FORM_ROUTE[r.form] || "";
      const sm = (r.ingredients[0]?.strength || "").match(/(\d+(?:\.\d+)?)\s*mg/i);
      location.hash = `#/drug/${res.rxcui}?n=${encodeURIComponent(r.brand || title(res.name))}${route && route !== "INJECTION" ? `&r=${encodeURIComponent(route)}` : ""}${sm ? `&s=${sm[1]}` : ""}`;
    };
  } catch (e) {
    out.innerHTML = `<div class="alert amb">${ic("alert")}<div><p>${e.code === "rate" ? "وصلت إلى الحد المسموح حالياً، حاول بعد قليل." : "تعذرت قراءة الصورة، حاول مرة أخرى."}</p></div></div>`;
  } finally { btn.disabled = !camImgs.length; }
});

/* ---------- boot ---------- */
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
aiReady();
go();
})();
