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
// Fluent 3D illustrations (img/3d/*.webp)
const i3 = (n, size = 40, cls = "") => `<img class="i3d ${cls}" src="img/3d/${n}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async">`;
const flag = (c, h = 18) => `<img class="flagimg" src="img/flags/${c}.png" height="${h}" alt="" loading="lazy">`;
const AR_RE = /[؀-ۿ]/;
// model glitch guard: Arabic text must not contain Cyrillic/CJK characters or Latin glued into Arabic words
const BAD_TXT = /[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]|[a-z][\u0600-\u06FF]|[\u0600-\u06FF][a-z]/i;
const okTxt = (t) => typeof t === "string" && t.trim() && !BAD_TXT.test(t);
let AI_READY = null;

/* ---------- site look settings (from the admin page) + anonymous visit counter ---------- */
const RPC = "https://ndivzngrcfqasrrnbqpc.supabase.co/rest/v1/rpc/";
const SBK = "sb_publishable_MTvYpnPzklb7ZXlTWj15VA_6vOChQQ0";
const rpc = (fn, args = {}) => fetch(RPC + fn, { method: "POST", headers: { apikey: SBK, "Content-Type": "application/json" }, body: JSON.stringify(args), keepalive: true });
const PREVIEW = (() => { try { return window.self !== window.top && window.parent.location.origin === location.origin; } catch { return false; } })();
let CFG = {}; try { CFG = JSON.parse(localStorage.getItem("tq_cfg") || "{}") || {}; } catch {}
const cf = (k, d) => (typeof CFG[k] === "string" && CFG[k].trim()) ? CFG[k].trim() : d;
const cfOn = (k) => CFG[k] !== false;
const cfList = (k, d) => { const v = cf(k, ""); const l = v ? v.split(/[,،\n]+/).map((x) => x.trim()).filter(Boolean) : []; return l.length ? l : d; };
const THEMES = {
  green: ["#0d4f43", "#14705f", "#e7f1ee", "#f1f7f5"], blue: ["#16407a", "#1f5fb4", "#e8eff9", "#f2f6fc"], teal: ["#0b5563", "#13808f", "#e5f3f5", "#f0f8f9"],
  purple: ["#3f2a78", "#5b3fa8", "#efeaf8", "#f6f3fb"], maroon: ["#6e1f2a", "#94303e", "#f7e9eb", "#fbf3f4"], navy: ["#14213d", "#25407a", "#e9ecf3", "#f3f5f9"],
};
function applyCfg() {
  const t = THEMES[CFG.theme] || THEMES.green, R = document.documentElement.style;
  ["--pri", "--pri2", "--pri-soft", "--pri-tint"].forEach((v, i) => R.setProperty(v, t[i]));
  const mt = $('meta[name="theme-color"]'); if (mt) mt.content = t[0];
  // announcement bar
  let an = $("#annc"); const dis = localStorage.getItem("tq_annc_x") === String(CFG._u || "");
  if (CFG.ann_on && cf("ann_text", "") && (PREVIEW || !dis)) {
    if (!an) { an = document.createElement("div"); an.id = "annc"; $("#top").after(an); }
    const link = cf("ann_link", "");
    an.className = "annc t-" + (["info", "warn", "ok", "red"].includes(CFG.ann_type) ? CFG.ann_type : "info");
    an.innerHTML = `<div class="wrap"><span class="an-t">${esc(cf("ann_text", ""))}${/^https?:\/\//.test(link) ? ` <a href="${esc(link)}" target="_blank" rel="noopener">${esc(cf("ann_link_text", "التفاصيل"))}</a>` : ""}</span><button aria-label="إغلاق">✕</button></div>`;
    an.querySelector("button").onclick = () => { localStorage.setItem("tq_annc_x", String(CFG._u || "")); an.remove(); };
  } else if (an) an.remove();
  // footer
  const cr = $("#crName"); if (cr) cr.textContent = cf("credit", "محمد الريسي");
  const wa = $("#waBtn"); if (wa) { const n = cf("wa", "96894257139").replace(/\D/g, ""); wa.href = `https://wa.me/${n}?text=${encodeURIComponent(cf("wa_msg", "مرحباً، أتواصل معك بخصوص موقع ترياق"))}`; wa.style.display = CFG.wa_on === false ? "none" : ""; }
}
async function loadCfg() {
  if (PREVIEW) return;
  try {
    const r = await rpc("tiryaq_config"); if (!r.ok) return;
    const c = await r.json(); if (!c || typeof c !== "object") return;
    if (c._u === CFG._u) return;
    CFG = c; localStorage.setItem("tq_cfg", JSON.stringify(c)); applyCfg();
    if (!parseHash().name && document.activeElement?.id !== "sq") home();
  } catch {}
}
addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.data?.type !== "tq-preview") return;
  CFG = e.data.cfg || {}; applyCfg();
  if (!parseHash().name) { home(); requestAnimationFrame(reveal); }
});
// visits: random device id only, no names, no IP stored
const NOTRACK = PREVIEW || localStorage.getItem("tq_admin") === "1" || (/^(localhost|127\.)/.test(location.hostname) && !localStorage.getItem("tq_track_test"));
const UA = navigator.userAgent;
const DEV = /iPad|Tablet/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) || (/Android/.test(UA) && !/Mobi/.test(UA)) ? "tablet" : /Mobi|iPhone|Android/i.test(UA) ? "mobile" : "desktop";
const OS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) ? "iOS" : /Android/.test(UA) ? "Android" : /Windows/.test(UA) ? "Windows" : /Mac OS X/.test(UA) ? "macOS" : /Linux|CrOS/.test(UA) ? "Linux" : "other";
const BR = /Instagram/.test(UA) ? "Instagram" : /FBAN|FBAV/.test(UA) ? "Facebook" : /Snapchat/.test(UA) ? "Snapchat" : /musical_ly|TikTok|Bytedance/i.test(UA) ? "TikTok" : /WhatsApp/.test(UA) ? "WhatsApp"
  : /Edg\//.test(UA) ? "Edge" : /SamsungBrowser/.test(UA) ? "Samsung" : /OPR\//.test(UA) ? "Opera" : /Firefox|FxiOS/.test(UA) ? "Firefox" : /CriOS|Chrome/.test(UA) ? "Chrome" : /Safari/.test(UA) ? "Safari" : "other";
const VIS = (() => {
  let v = "", nv = false;
  try { v = localStorage.getItem("tq_vid") || ""; if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem("tq_vid", v); nv = true; } } catch { v = "nostore"; }
  return { v, nv };
})();
function sessionId() {
  const now = Date.now(); let s = localStorage.getItem("tq_sid"), t = +localStorage.getItem("tq_sid_t") || 0, fresh = false;
  if (!s || now - t > 30 * 60e3) { s = now.toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem("tq_sid", s); fresh = true; }
  localStorage.setItem("tq_sid_t", now); return { s, fresh };
}
function refSrc() {
  const u = new URLSearchParams(location.search).get("utm_source"); if (u) return u.slice(0, 40);
  try { const h = new URL(document.referrer).hostname; return h && h !== location.hostname ? h.replace(/^www\./, "") : ""; } catch { return ""; }
}
function track(kind, x = {}) {
  if (NOTRACK) return;
  try {
    const ss = sessionId();
    const p = { kind, vid: VIS.v, sid: ss.s, nv: VIS.nv && kind === "view", dev: DEV, os: OS, br: BR, app: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, ...x };
    if (kind === "view" && ss.fresh) p.ref = refSrc();
    VIS.nv = false;
    rpc("tiryaq_track", { p }).catch(() => {});
  } catch {}
}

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
  const om = await omanByTrade(q).catch(() => []);
  const seenT = new Set();
  for (const it of om) { const nm = title(it.t.split(/\s+\d/)[0]); if (seenT.has(nm)) continue; seenT.add(nm); out.push({ label: nm, sub: "مسجّل في عُمان · " + it.i.map((x) => x.n).join(" + "), term: it.t }); if (out.length >= 3) break; }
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
// strict name match: approximate search can return a *different* drug (e.g. Fevadol -> Frenadol)
const nName = (x) => String(x || "").toLowerCase().replace(/\s+and\s+/g, " / ").replace(/[^a-z0-9 /]/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
function closeName(name, q) {
  const a = nName(name), b = nName(q); if (!a || !b) return false;
  // exact name only (or one typo in a long name): a shorter or longer name can be a different product
  // (e.g. "amoxicillin / clavulanate" must never resolve to plain "amoxicillin")
  if (a === b) return true;
  return b.length >= 8 && lev(a, b) <= 1 && a.split("/").length === b.split("/").length;
}
async function rxResolve(term) {
  const t = String(term).replace(/\s+and\s+/gi, " / ");
  const j = await getJSON(`${RX}/approximateTerm.json?term=${encodeURIComponent(t)}&maxEntries=8&option=1`);
  const c = j?.approximateGroup?.candidate || [];
  const tried = new Set();
  for (const x of c) {
    if (tried.has(x.rxcui)) continue;
    let name = x.name;
    if (!name) { const same = c.find((y) => y.rxcui === x.rxcui && y.name); name = same?.name || (await rxProps(x.rxcui))?.name; }
    tried.add(x.rxcui);
    if (closeName(name, t)) return rxResolveCui(x.rxcui);
    if (tried.size >= 4) break;
  }
  return null;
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
const routes = { "": home, drug: drugPage, cabinet: cabinetPage, about: aboutPage, profile: profilePage };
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
  track("view", { page: routes[r.name] ? (r.name || "home") : "home", drug: r.name === "drug" ? (r.q.get("n") || r.arg).slice(0, 80) : null });
  window.scrollTo({ top: 0 });
  updateCabCount(); updateProfDot();
  requestAnimationFrame(reveal);
}
addEventListener("hashchange", go);
addEventListener("scroll", () => $("#top").classList.toggle("sc", scrollY > 4), { passive: true });

/* ---------- search widget ---------- */
function searchHTML(big = true) {
  return `<div class="search" ${big ? "" : 'style="margin:0"'}>
    <form class="sbox" id="sform" autocomplete="off">
      <span class="ic">${ic("search")}</span>
      <input id="sq" type="search" placeholder="اسم الدواء… مثل بنادول" aria-label="اسم الدواء" enterkeyhint="search">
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
  if (!rxcui) track("search", { term: String(display || term || "").slice(0, 80) });
  let t = term;
  if (AR_RE.test(t)) { const m = arLookup(t); if (!m) return notFound(display); t = m; }
  if (rxcui) return (location.hash = `#/drug/${rxcui}?n=${encodeURIComponent(display || "")}`);
  const busy = toastBusy("جارٍ البحث…");
  try {
    let r = null;
    if (/^[a-z]/i.test(t)) {
      // 1) Omani registered trade name: the MOH list gives its active ingredients
      //    (an exact RxNorm brand match is checked inside rxResolve below as well)
      const om = await omanByTrade(t);
      if (om[0]) {
        // RxNorm names combinations alphabetically ("acetaminophen / diphenhydramine")
        r = await rxResolve([...new Set(om[0].i.map((x) => usName(x.n)))].sort().join(" / "));
      }
    }
    // 2) international name (RxNorm)
    if (!r) r = await rxResolve(t);
    if (!r && /^[a-z]/i.test(t)) {
      // Gulf trade name unknown to RxNorm: the Saudi registry gives its scientific name
      const q = t.toLowerCase().split(/\s+/)[0];
      const sf = await ai("sfda", { q, by: "trade" }, 30000).catch(() => null);
      const its = sf?.items || [];
      const full = t.toLowerCase().trim();
      let cand = its.filter((it) => it.trade.toLowerCase().startsWith(full));
      if (!cand.length && !full.includes(" ")) cand = its.filter((it) => it.trade.toLowerCase().split(/[\s\-]+/)[0] === q);
      // the plain product (fewest ingredients) of that brand, not "Sinus"/"Cold" combinations
      cand.sort((a, b) => a.sci.split(",").length - b.sci.split(",").length || a.trade.length - b.trade.length);
      const US = Object.fromEntries(Object.entries(INN).map(([us, inn]) => [inn, us]));
      const sci = cand[0]?.sci;
      if (sci) r = await rxResolve([...new Set(sci.split(",").map((x) => usName(x.trim())))].sort().join(" / "));
    }
    if (!r) return notFound(display);
    location.hash = `#/drug/${r.rxcui}?n=${encodeURIComponent(display || "")}`;
  } catch { toast("تعذر الاتصال بقاعدة الأدوية، حاول مرة أخرى."); }
  finally { busy(); }
}
function toastBusy(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); return () => t.classList.remove("on"); }
function notFound(q) {
  toast(`لم نجد دواءً باسم «${q}». جرّب الاسم العلمي أو الاسم بالإنجليزية كما هو على العلبة.`);
}


/* ---------- visual helpers ---------- */
let RVO = null;
function reveal() {
  const els = $$(".rv:not(.in)");
  if (!("IntersectionObserver" in window)) return els.forEach((e) => e.classList.add("in"));
  RVO ??= new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); RVO.unobserve(e.target); } }), { rootMargin: "0px 0px -40px 0px" });
  els.forEach((e) => RVO.observe(e));
}
function countUp(el, to, ms = 1400) {
  if (!el) return;
  const t0 = performance.now(), fmt = (n) => Math.round(n).toLocaleString("en-US");
  const f = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = (el.dataset.pre || "") + fmt(to * (1 - Math.pow(1 - k, 3))) + (el.dataset.suf || ""); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
// colour pair for a drug, stable per name (pill illustration)
const PAL = [["#0d4f43", "#ffffff"], ["#e07b39", "#fff4e6"], ["#2e6fd8", "#eef4ff"], ["#b42318", "#fff1f0"], ["#7a5af8", "#f4f0ff"], ["#0f7a4a", "#effaf3"], ["#c4320a", "#fde68a"], ["#155eef", "#ffffff"]];
const palOf = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
const capHTML = (name, extra = "", cls = "") => { const [a, b] = palOf(name); return `<span class="cap ${cls}" style="--c1:${a};--c2:${b};${extra}"></span>`; };

/* ---------- health profile ---------- */
const CONDS = [
  ["liver", "أمراض الكبد", "liver disease"], ["kidney", "أمراض الكلى", "kidney disease"],
  ["bp", "ضغط الدم المرتفع", "high blood pressure"], ["heart", "أمراض القلب", "heart disease"],
  ["diabetes", "السكري", "diabetes"], ["asthma", "الربو", "asthma"],
  ["ulcer", "قرحة أو نزيف المعدة", "stomach ulcer or stomach bleeding problems"], ["bleeding", "اضطراب تخثر الدم", "bleeding disorder"],
  ["thyroid", "أمراض الغدة الدرقية", "thyroid disease"], ["epilepsy", "الصرع أو التشنجات", "seizures or epilepsy"],
  ["glaucoma", "الزرق (المياه الزرقاء)", "glaucoma"], ["prostate", "تضخم البروستاتا", "enlarged prostate or trouble urinating"],
  ["depression", "الاكتئاب أو القلق", "depression or anxiety"], ["g6pd", "نقص إنزيم G6PD (أنيميا الفول)", "G6PD deficiency"],
];
const getProf = () => store.get("profile", null);
const profHash = (p) => { const s = JSON.stringify(p); let h = 0; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
function updateProfDot() { const d = $("#profDot"); if (d) d.hidden = !!getProf(); }
function profSummary(p) {
  const out = [];
  if (p.age) out.push(`${p.age} سنة`);
  if (p.sex) out.push(p.sex === "f" ? "أنثى" : "ذكر");
  if (p.pregnant) out.push("حامل");
  if (p.breastfeeding) out.push("مرضعة");
  for (const k of p.conds || []) { const c = CONDS.find((x) => x[0] === k); if (c) out.push(c[1]); }
  if (p.allergies) out.push("حساسية: " + p.allergies);
  return out;
}
function profilePage() {
  const p = getProf() || { age: 30, sex: "", pregnant: false, breastfeeding: false, conds: [], allergies: "" };
  const back = sessionStorage.getItem("tq_back") || "";
  app.innerHTML = `<section class="wrap page fade" style="max-width:760px">
    <div class="you" style="margin-top:0">
      <h3><span class="hi3">${i3("clipboard", 40)}</span>ملفي الصحي</h3>
      <p style="color:var(--mute);margin:6px 0 0;font-size:14.5px">نستخدمه لنعرض لك من النشرة الرسمية الجرعة المكتوبة لفئتك العمرية، والتحذيرات التي تخص حالتك. يُحفظ في جهازك فقط، ولا يُرسل إلا مع طلب الدواء الذي تفتحه.</p>
      <div class="fld"><div class="lb">العمر</div>
        <div class="agebox"><input type="range" id="pAge" min="0" max="100" value="${p.age || 30}"><output id="pAgeO">${p.age || 30} سنة</output></div></div>
      <div class="fld"><div class="lb">الجنس</div>
        <div class="seg" id="pSex"><button data-v="m" class="${p.sex === "m" ? "on" : ""}">ذكر</button><button data-v="f" class="${p.sex === "f" ? "on" : ""}">أنثى</button></div></div>
      <div class="fld" id="pPregF" ${p.sex === "f" ? "" : "hidden"}><div class="lb">الحمل والرضاعة</div>
        <div class="conds" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          <button data-t="pregnant" class="${p.pregnant ? "on" : ""}"><span class="ck"></span>حامل</button>
          <button data-t="breastfeeding" class="${p.breastfeeding ? "on" : ""}"><span class="ck"></span>مرضعة</button></div></div>
      <div class="fld"><div class="lb">الأمراض المزمنة (اختر ما ينطبق)</div>
        <div class="conds" id="pConds">${CONDS.map(([k, ar]) => `<button data-k="${k}" class="${(p.conds || []).includes(k) ? "on" : ""}"><span class="ck"></span>${ar}</button>`).join("")}</div></div>
      <div class="fld"><label for="pAll">حساسية من أدوية (اختياري)</label><input class="tin" id="pAll" maxlength="80" placeholder="مثلاً: البنسلين" value="${esc(p.allergies || "")}"></div>
      <div style="display:flex;gap:8px;margin-top:20px;flex-wrap:wrap">
        <button class="btn pri" id="pSave" style="flex:1">${ic("check")} حفظ الملف</button>
        ${getProf() ? `<button class="btn sec" id="pDel">حذف الملف</button>` : ""}
      </div>
      <p style="font-size:13px;color:var(--mute);margin:12px 0 0">لا نحسب جرعات حسب الوزن، ولا نغيّر جرعة وصفها طبيبك. نعرض فقط ما تقوله النشرة الرسمية لفئتك، مع النص الأصلي.</p>
    </div></section>`;
  const st = { ...p, conds: [...(p.conds || [])] };
  $("#pAge").oninput = (e) => { st.age = +e.target.value; $("#pAgeO").textContent = st.age + " سنة"; };
  $$("#pSex button").forEach((b) => b.onclick = () => {
    st.sex = b.dataset.v; $$("#pSex button").forEach((x) => x.classList.toggle("on", x === b));
    $("#pPregF").hidden = st.sex !== "f";
    if (st.sex !== "f") { st.pregnant = false; st.breastfeeding = false; }
  });
  $$("#pPregF button").forEach((b) => b.onclick = () => { st[b.dataset.t] = !st[b.dataset.t]; b.classList.toggle("on", st[b.dataset.t]); });
  $$("#pConds button").forEach((b) => b.onclick = () => { const k = b.dataset.k; st.conds = st.conds.includes(k) ? st.conds.filter((x) => x !== k) : [...st.conds, k]; b.classList.toggle("on"); });
  $("#pSave").onclick = () => {
    st.allergies = $("#pAll").value.trim();
    if (st.sex !== "f") { st.pregnant = false; st.breastfeeding = false; }
    store.set("profile", st); toast("تم حفظ ملفك الصحي");
    sessionStorage.removeItem("tq_back"); location.hash = back || "#/";
  };
  const del = $("#pDel"); if (del) del.onclick = () => { localStorage.removeItem("tq_profile"); toast("تم حذف الملف"); go(); };
}
function goProfile() { sessionStorage.setItem("tq_back", location.hash); location.hash = "#/profile"; }

async function loadYou(ctx) {
  const z = $("#you"); if (!z) return;
  const p = getProf();
  if (!p) {
    z.innerHTML = `<div class="you empty rv"><span style="flex:none">${i3("clipboard", 56)}</span>
      <div style="flex:1"><h3 style="font-size:17px">اعرف ما يخصك أنت من هذا الدواء</h3><p style="margin:2px 0 0;color:var(--mute);font-size:14.5px">أدخل عمرك وأمراضك المزمنة مرة واحدة، ونعرض لك الجرعة المكتوبة لفئتك والتحذيرات التي تخص حالتك.</p></div>
      <button class="btn pri" id="youGo">${ic("user")} أنشئ ملفي الصحي</button></div>`;
    $("#youGo").onclick = goProfile; reveal(); return;
  }
  if (!(await aiReady())) { z.innerHTML = ""; return; }
  const meds = store.get("cab", []).filter((m) => m.setId !== ctx.L.set_id).map((m) => m.en || m.name);
  const prof = { age: p.age, sex: p.sex, pregnant: p.pregnant, breastfeeding: p.breastfeeding,
    conditions: (p.conds || []).map((k) => CONDS.find((c) => c[0] === k)?.[2]).filter(Boolean), meds, allergies: p.allergies };
  const key = "you:" + ctx.L.set_id + ":" + profHash(prof);
  const chips = profSummary(p).map((x) => `<span>${esc(x)}</span>`).join("");
  const who = p.pregnant ? "pregnant" : p.age >= 65 ? "older" : p.age && p.age < 12 ? "baby" : p.sex === "f" ? "woman" : "man";
  const head = `<h3><span class="hi3">${i3(who, 40)}</span>ما يخصك أنت<button class="btn ghost sm" id="youEd" style="margin-inline-start:auto">تعديل ملفي</button></h3><div class="pchips">${chips}</div>`;
  z.innerHTML = `<div class="you">${head}<div class="loading-ai" style="margin-top:10px;border:0;padding:8px 0;background:transparent"><span class="spin"></span>نطابق ملفك الصحي مع النشرة الرسمية…</div></div>`;
  $("#youEd").onclick = goProfile;
  let r = store.get("youc", {})[key];
  if (!r) {
    try {
      r = await ai("personal", { set_id: ctx.L.set_id, profile: prof }, 120000);
      const c = store.get("youc", {}); c[key] = r; const ks = Object.keys(c); if (ks.length > 30) delete c[ks[0]]; store.set("youc", c);
    } catch (e) {
      if (ctx.run === RUN && $("#you")) { z.innerHTML = `<div class="you">${head}<p style="color:var(--mute)">${e.code === "rate" ? "وصلت إلى الحد المسموح حالياً، حاول بعد قليل." : "تعذر تجهيز هذا القسم الآن."}</p></div>`; $("#youEd").onclick = goProfile; }
      return;
    }
  }
  if (ctx.run !== RUN || !$("#you")) return;
  ctx.you = r;
  const dose = (r.dose || []).filter((b) => okTxt(b.t));
  const al = (r.alerts || []).filter((b) => okTxt(b.t));
  const LV = { stop: "لا تستخدمه", ask: "استشر أولاً", info: "للعلم" };
  const order = { stop: 0, ask: 1, info: 2 };
  al.sort((a, b) => order[a.level] - order[b.level]);
  z.innerHTML = `<div class="you fade">${head}
    ${dose.length ? `<div class="sub">الجرعة المكتوبة لفئتك في النشرة</div>${bulletsHTML(dose)}` : ""}
    <div class="sub">تنبيهات تخص حالتك</div>
    ${al.length ? al.map((a) => { const i = ++QI; return `<div class="al ${a.level}"><span class="lv">${LV[a.level]}</span><div>${a.about ? `<span class="ab">${esc(a.about)}</span>` : ""}${esc(a.t)}${citeBtn(a, i)}${quoteBox(a, i)}</div></div>`; }).join("")
      : `<p style="color:var(--mute);margin:6px 0 0;font-size:14.5px">لم تذكر النشرة شيئاً عن حالاتك المسجلة. هذا لا يعني أن الدواء مناسب لك بالتأكيد، فأخبر الصيدلي بأمراضك وأدويتك.</p>`}
    ${okTxt(r.note_ar) ? `<p style="margin:12px 0 0;font-size:14.5px;color:#7a4b12">${esc(r.note_ar)}</p>` : ""}
  </div>`;
  $("#youEd").onclick = goProfile; bindCites(z);
  renderClock(ctx);
}

/* ---------- dose clock ---------- */
function parseSchedule(texts) {
  let every = 0, range = "", maxU = 0, unitW = "", per = 0;
  for (const t of texts) {
    const m = t.match(/كل\s*(\d+)\s*(?:(?:إلى|الى|-|–|أو|او|حتى)\s*(\d+)\s*)?ساع/);
    if (m && !every) { every = +(m[2] || m[1]); range = m[2] ? `${m[1]} إلى ${m[2]}` : m[1]; }
    const x = t.match(/(?:أكثر من|تتجاوز|يتجاوز|تزيد عن)\s*(\d+)\s*(أقراص|قرص|كبسولات|كبسولة|جرعات|جرعة)/);
    if (x && !maxU) { maxU = +x[1]; unitW = x[2]; }
    if (!per) { if (/قرصين|قرصان|كبسولتين|كبسولتان/.test(t)) per = 2; else if (/(?:^|\s)(?:قرص|كبسولة) واحد/.test(t)) per = 1; }
  }
  if (!every || every > 24) return null;
  let times = Math.floor(24 / every);
  if (maxU) { const isDose = /جرع/.test(unitW); const cap = isDose ? maxU : Math.floor(maxU / (per || 1)); if (cap > 0) times = Math.min(times, cap); }
  return { every, range, times, maxU, unitW };
}
function renderClock(ctx) {
  const z = $("#clockZone"); if (!z) return;
  const texts = [...(ctx.you?.dose || []), ...(ctx.explain?.groups?.how || [])].map((b) => b.t);
  const sc = parseSchedule(texts);
  if (!sc) { z.innerHTML = ""; return; }
  const now = new Date(); const def = `${String(now.getHours()).padStart(2, "0")}:00`;
  z.innerHTML = `<div class="clockc rv">
    <svg viewBox="0 0 220 220" id="clkSvg" aria-hidden="true"></svg>
    <div><h3>${i3("alarm", 36)} منظّم الجرعات</h3>
      <p class="d">النشرة تذكر: جرعة كل ${esc(sc.range)} ساعات${sc.maxU ? `، وبحد أقصى ${sc.maxU} ${esc(sc.unitW)} خلال 24 ساعة` : ""}. اختر وقت أول جرعة ونرتّب لك اليوم.</p>
      <label>وقت أول جرعة <input type="time" id="clkT" value="${def}"></label>
      <div class="slots" id="clkS"></div>
      <button class="btn sec sm" id="clkIcs">${ic("calendar")} أضف التذكيرات إلى التقويم</button>
      <p style="font-size:12.5px;color:var(--mute);margin:10px 0 0">جدول تنظيمي فقط حسب النشرة. إذا وصف لك الطبيب جرعة مختلفة فاتبع وصفته.</p></div></div>`;
  const draw = () => {
    const [h, m] = ($("#clkT").value || def).split(":").map(Number);
    const slots = []; for (let i = 0; i < sc.times; i++) slots.push((h * 60 + m + i * sc.every * 60) % 1440);
    const fmt = (t) => { const H = Math.floor(t / 60), M = t % 60; const ap = H < 12 ? "ص" : "م"; return `${H % 12 || 12}:${String(M).padStart(2, "0")} ${ap}`; };
    $("#clkS").innerHTML = slots.map((t, i) => `<span>${i + 1}. ${fmt(t)}</span>`).join("");
    const pt = (t, r) => { const a = (t / 1440) * 2 * Math.PI - Math.PI / 2; return [110 + r * Math.cos(a), 110 + r * Math.sin(a)]; };
    let g = `<circle cx="110" cy="110" r="96" fill="#f1f7f5" stroke="#d3e7e1" stroke-width="2"/>`;
    for (let i = 0; i < 24; i++) { const [x1, y1] = pt(i * 60, 88), [x2, y2] = pt(i * 60, i % 6 ? 92 : 84); g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9fb5ae" stroke-width="${i % 6 ? 1 : 2}"/>`; }
    [["12 ص", 0], ["6 ص", 360], ["12 م", 720], ["6 م", 1080]].forEach(([l, t]) => { const [x, y] = pt(t, 70); g += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="#64746f" font-family="IBM Plex Sans Arabic">${l}</text>`; });
    const nowT = new Date().getHours() * 60 + new Date().getMinutes(); const [nx, ny] = pt(nowT, 58);
    g += `<line x1="110" y1="110" x2="${nx}" y2="${ny}" stroke="#0f1d1a" stroke-width="3" stroke-linecap="round"/><circle cx="110" cy="110" r="5" fill="#0f1d1a"/>`;
    slots.forEach((t, i) => { const [x, y] = pt(t, 96); g += `<circle cx="${x}" cy="${y}" r="13" fill="#0d4f43" stroke="#fff" stroke-width="3"><animate attributeName="r" values="11;14;11" dur="2.4s" begin="${i * 0.3}s" repeatCount="indefinite"/></circle><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="IBM Plex Sans">${i + 1}</text>`; });
    $("#clkSvg").innerHTML = g;
    return slots;
  };
  let slots = draw();
  $("#clkT").oninput = () => { slots = draw(); };
  $("#clkIcs").onclick = () => {
    const d0 = new Date(); const [h, m] = ($("#clkT").value || def).split(":").map(Number); d0.setHours(h, m, 0, 0);
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const nm = String(ctx.nameAr || ctx.display).replace(/[,;\n]/g, " ");
    let ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Tiryaq//AR\r\n";
    slots.forEach((t, i) => {
      const d = new Date(d0.getTime() + i * sc.every * 3600e3);
      ics += `BEGIN:VEVENT\r\nUID:tq-${Date.now()}-${i}@tiryaq\r\nDTSTAMP:${stamp(new Date())}\r\nDTSTART:${stamp(d)}\r\nDURATION:PT10M\r\nSUMMARY:جرعة ${nm} (${i + 1})\r\nRRULE:FREQ=DAILY;COUNT=7\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:موعد جرعة ${nm}\r\nTRIGGER:PT0M\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
    });
    ics += "END:VCALENDAR\r\n";
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "tiryaq-doses.ics"; a.click();
    toast("افتح الملف لإضافة التذكيرات لمدة 7 أيام");
  };
  reveal();
}

/* ---------- Saudi FDA registry ---------- */
function arBrand(ar) { const k = normAr(ar).replace(/^ال/, ""); for (const [a, b] of Object.entries(D.AR_BRAND || {})) if (normAr(a) === k) return b; return ""; }
const INN = { clavulanate: "clavulan", acetaminophen: "paracetamol", albuterol: "salbutamol", glyburide: "glibenclamide", epinephrine: "adrenaline", norepinephrine: "noradrenaline",
  clavulanate: "clavulan", meperidine: "pethidine", cyclosporine: "ciclosporin", dicyclomine: "dicycloverine", levalbuterol: "levosalbutamol", isoproterenol: "isoprenaline" };
// Omani/Saudi INN wording -> RxNorm (US) ingredient name
const US_OF = { paracetamol: "acetaminophen", salbutamol: "albuterol", glibenclamide: "glyburide", adrenaline: "epinephrine", noradrenaline: "norepinephrine",
  clavulanic: "clavulanate", pethidine: "meperidine", ciclosporin: "cyclosporine", dicycloverine: "dicyclomine", levosalbutamol: "levalbuterol", isoprenaline: "isoproterenol",
  aciclovir: "acyclovir", frusemide: "furosemide", lignocaine: "lidocaine", amoxycillin: "amoxicillin", amoxicyllin: "amoxicillin", sulphamethoxazole: "sulfamethoxazole", chlorphenamine: "chlorpheniramine" };
const usName = (n) => { const w = String(n).toLowerCase().split(/\s+/)[0]; return US_OF[w] || w; };
const innOf = (n) => { const f = String(n).toLowerCase().split(/\s+/)[0]; return INN[f] || f; };
async function sfdaFor(ings, brand) {
  const want = ings.map((i) => innOf(i.name));
  const calls = [ai("sfda", { q: want[0], by: "sci" }, 30000).catch(() => null)];
  if (brand && /^[a-z][a-z0-9 \-]{2,}$/i.test(brand)) calls.unshift(ai("sfda", { q: brand.split(/\s+/)[0], by: "trade" }, 30000).catch(() => null));
  const res = await Promise.all(calls);
  const seen = new Set(), items = [];
  for (const r of res) for (const it of r?.items || []) {
    const parts = it.sci.toLowerCase().split(/\s*,\s*/).filter(Boolean);
    const ok = parts.length === want.length && want.every((w) => parts.some((p) => p.includes(w)));
    if (ok && !seen.has(it.href)) { seen.add(it.href); items.push(it); }
  }
  return { items, any: res.some((r) => r && r.ok) };
}
async function loadReg(ctx, ings, brand) {
  const z = $("#regZone"); if (!z) return;
  z.innerHTML = `<div class="reg"><h3><span class="flag fl">${flag("sa", 22)}</span>مسجّل في المملكة العربية السعودية</h3><div class="loading-ai" style="border:0;padding:10px 0;background:transparent"><span class="spin"></span>نبحث في سجل هيئة الغذاء والدواء السعودية…</div></div>`;
  const { items, any } = await sfdaFor(ings, brand);
  if (ctx.run !== RUN || !$("#regZone")) return;
  const fmtS = (it) => it.strength ? `${it.strength.replace(/,/g, " / ")} ${it.unit || ""}`.trim() : "";
  const legal = (l) => /otc/i.test(l) ? `<span class="lg otc">بدون وصفة</span>` : /prescri/i.test(l) ? `<span class="lg rx">بوصفة طبية</span>` : "";
  z.innerHTML = `<div class="reg rv">
    <h3><span class="flag fl">${flag("sa", 22)}</span>مسجّل في المملكة العربية السعودية</h3>
    <p class="d">من السجل الرسمي للأدوية في الهيئة العامة للغذاء والدواء (SFDA): الأسماء التجارية المتداولة في الخليج بنفس المادة الفعالة، مع التركيز والسعر وطريقة الصرف.</p>
    ${items.length ? `<div class="rgrid">${items.slice(0, 9).map((it) => `<div class="rcard">
        <b>${esc(title(it.trade))}</b>
        <span class="meta">${esc(fmtS(it))}${it.form ? " · " + esc(it.form) : ""}</span>
        ${it.storage ? `<span class="meta">${esc(it.storage)}</span>` : ""}
        <div class="row2"><span class="price">${it.price ? esc(it.price) + " ر.س" : ""}</span>${legal(it.legal || "")}</div>
        ${it.href ? `<a href="https://www.sfda.gov.sa${esc(it.href)}" target="_blank" rel="noopener">تفاصيل السجل ↗</a>` : ""}</div>`).join("")}</div>`
      : `<p style="color:var(--mute);margin:0">${any ? "لم نجد منتجاً مسجلاً بنفس المادة الفعالة في نتائج السجل السعودي." : "تعذر الوصول إلى سجل هيئة الغذاء والدواء السعودية الآن."}</p>`}
    <div class="omn">${ic("globe")}<span>مرجع خليجي إضافي إلى جانب القائمة العُمانية الرسمية. الأسعار هنا بالريال السعودي.</span></div>
  </div>`;
  reveal();
}


/* ---------- Oman MOH registered products (official price list) ---------- */
let OMAN = null;
async function omanData() {
  if (OMAN) return OMAN;
  const r = await fetch("oman.json", { cache: "force-cache" });
  const j = await r.json();
  for (const it of j.items) {
    it._k = it.i.map((x) => x.n.toLowerCase().replace(/[^a-z]/g, ""));
    it._t = it.t.toLowerCase();
  }
  OMAN = j;
  return j;
}
const keyOf = (n) => innOf(n).replace(/[^a-z]/g, "");
// products whose active ingredients are exactly the wanted ones
function omanMatch(data, ings) {
  const want = ings.map((i) => keyOf(i.name));
  return data.items.filter((it) => it._k.length === want.length && want.every((w) => it._k.some((k) => k.startsWith(w) || (w.length > 6 && k.startsWith(w.slice(0, w.length - 1))))));
}
// a Latin trade name typed by the user → Omani products of that brand (plain product first)
async function omanByTrade(q) {
  const d = await omanData().catch(() => null); if (!d) return [];
  const s = q.toLowerCase().trim(); if (s.length < 3) return [];
  // whole typed phrase first ("panadol extra" -> Panadol Extra), then the brand's other products
  const full = d.items.filter((it) => it._t.startsWith(s + " ") || it._t === s);
  const brand = d.items.filter((it) => it._t.split(/[\s\-]+/)[0] === s.split(/\s+/)[0] && !full.includes(it));
  const byIng = (a, b) => a.i.length - b.i.length || a.t.length - b.t.length;
  // a multi-word name that is not in the list must not fall back to the brand's plain product
  return [...full.sort(byIng), ...(s.includes(" ") ? [] : brand.sort(byIng))];
}
async function loadOman(ctx, ings, brand) {
  const z = $("#omanZone"); if (!z) return;
  let d;
  try { d = await omanData(); } catch { z.innerHTML = ""; return; }
  if (ctx.run !== RUN || !$("#omanZone")) return;
  let items = omanMatch(d, ings);
  // the brand the user searched for comes first
  const b = (brand || "").toLowerCase().split(/\s+/)[0];
  if (b) items.sort((x, y) => (y._t.startsWith(b) ? 1 : 0) - (x._t.startsWith(b) ? 1 : 0));
  // one card per product, with every pack size and its price
  const groups = [];
  const byT = new Map();
  for (const it of items) { const k = it.t.toUpperCase(); if (!byT.has(k)) { byT.set(k, { ...it, packs: [] }); groups.push(byT.get(k)); } byT.get(k).packs.push(it); }
  const show = groups.slice(0, 6);
  const card = (g) => `<div class="rcard om">
      <b>${esc(title(g.t))}</b>
      <span class="meta">${esc(g.i.map((x) => `${x.n}${x.s ? " " + x.s : ""}`).join(" + "))}</span>
      <div class="packs">${g.packs.map((x) => `<span><em>${esc(x.p)}</em><b>${x.pr ? esc(x.pr) + " ر.ع" : "—"}</b></span>`).join("")}</div>
      <span class="regno">${esc(g.m)}${g.m ? " · " : ""}<span class="ltr">${esc(g.packs.map((x) => x.r).join("، "))}</span></span></div>`;
  z.innerHTML = `<div class="reg omanp rv">
    <h3><span class="flag fl">${flag("om", 22)}</span>مسجّل في سلطنة عُمان</h3>
    <p class="d">من القائمة الرسمية للمستحضرات الصيدلانية المسجلة وأسعارها، الصادرة عن مركز سلامة الدواء بوزارة الصحة العُمانية (آخر تحديث ${esc(d.meta.updated)}). الأسعار بالريال العُماني كما اعتمدتها الوزارة.</p>
    ${show.length ? `<div class="rgrid">${show.map(card).join("")}</div>
      ${groups.length > show.length ? `<button class="btn sec sm" id="omMore" style="margin-top:12px">عرض كل المنتجات (${groups.length})</button>` : ""}`
      : `<p style="color:var(--mute);margin:0">لم نجد منتجاً بنفس المادة الفعالة في القائمة العُمانية الرسمية. قد يكون مسجلاً باسم علمي مختلف، فاسأل الصيدلي.</p>`}
    <div class="omn">${ic("doc")}<span>المصدر: <a href="${esc(d.meta.url)}" target="_blank" rel="noopener">وزارة الصحة — مركز سلامة الدواء ↗</a>. وجود المنتج في القائمة يعني أنه مسجل في عُمان، والسعر هو السعر المعتمد للجمهور.</span></div>
  </div>`;
  const bd = $("#omBadge");
  if (bd && groups.length) { const prices = items.map((x) => parseFloat(x.pr)).filter((x) => x > 0); bd.hidden = false; bd.innerHTML = `${flag("om", 12)} مسجّل في عُمان${prices.length ? ` · من ${Math.min(...prices).toFixed(2)} ر.ع` : ""}`; }
  const more = $("#omMore"); if (more) more.onclick = () => { $(".omanp .rgrid").innerHTML = groups.map(card).join(""); more.remove(); };
  reveal();
}

/* ---------- HOME ---------- */
const TICK = ["بنادول", "بروفين", "أوجمنتين", "جلوكوفاج", "كونكور", "نيكسيوم", "فولتارين", "زيرتك", "ليبيتور", "نورفاسك", "فنتولين", "تلفاست", "بلافيكس", "سيبرالكس", "كلاريتين", "أموكسيل"];
function home() {
  const recent = store.get("recent", []).slice(0, 6);
  const p = getProf();
  const caps = [
    ["a", "--w:92px;--r:-28deg;--d:9s;top:30px;right:6%", ""], ["b", "--w:64px;--r:24deg;--d:11s;--dl:-3s;top:210px;right:2%", ""],
    ["c", "--w:74px;--r:-60deg;--d:10s;--dl:-5s;top:60px;left:7%", "hide-m"], ["d", "--w:56px;--r:40deg;--d:12s;--dl:-2s;top:300px;left:3%", "hide-m"],
  ];
  const plus = (st) => `<svg class="plus" style="${st}" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`;
  app.innerHTML = `<section class="wrap hero">
    <div class="fx" aria-hidden="true">
      <span class="blob a"></span><span class="blob b"></span><span class="blob c"></span>
      ${[["pill", "top:24px;right:4%;--d:9s", 92, ""], ["stethoscope", "top:300px;right:1%;--d:11s;--dl:-3s", 78, "hide-m"], ["syringe", "top:40px;left:6%;--d:10s;--dl:-5s", 74, "hide-m"],
         ["thermometer", "top:250px;left:2%;--d:12s;--dl:-2s", 64, "hide-m"], ["bandage", "top:130px;left:22%;--d:13s;--dl:-6s", 46, "hide-m"], ["dna", "top:300px;right:22%;--d:14s;--dl:-4s", 50, "hide-m"]]
        .map(([n, st, sz, cls]) => `<img class="f3 ${cls}" src="img/3d/${n}.webp" style="${st}" width="${sz}" height="${sz}" alt="">`).join("")}
      <span class="tab" style="--w:44px;top:150px;right:16%;--dl:-4s"></span><span class="tab" style="--w:30px;top:20px;left:20%;--d:14s"></span>
      ${plus("top:120px;left:14%;width:26px")}${plus("top:260px;right:24%;width:18px;animation-delay:-5s")}
      <svg class="mol" viewBox="0 0 180 120"><line x1="20" y1="60" x2="70" y2="30"/><line x1="70" y1="30" x2="120" y2="60"/><line x1="120" y1="60" x2="160" y2="30"/><line x1="70" y1="30" x2="70" y2="4"/><line x1="120" y1="60" x2="120" y2="105"/><circle cx="20" cy="60" r="7"/><circle cx="70" cy="30" r="7"/><circle cx="120" cy="60" r="7"/><circle cx="160" cy="30" r="7"/><circle cx="120" cy="105" r="6"/></svg>
    </div>
    <span class="eyebrow fade">${flag("om", 13)} ${esc(cf("eyebrow", "مرجعك الأول: وزارة الصحة العُمانية"))}</span>
    <h1 class="fade">${esc(cf("h1a", "اعرف دواءك"))}<br><em>${esc(cf("h1b", "من مصدره الرسمي"))}</em></h1>
    <p class="lead fade">${esc(cf("lead", "اكتب اسم الدواء أو صوّر العلبة"))}</p>
    ${cfOn("show_perks") ? `<div class="perks fade">
      <span>${i3("pill", 22)} ${esc(cf("perk1", "سعره الرسمي في عُمان"))}</span>
      <span>${i3("page", 22)} ${esc(cf("perk2", "شرح عربي من النشرة"))}</span>
      <span>${i3("stethoscope", 22)} ${esc(cf("perk3", "جرعتك حسب عمرك"))}</span>
    </div>` : ""}
    ${searchHTML()}
    <div class="chips">
      ${recent.length ? `<span class="lbl">بحثت مؤخراً:</span>` + recent.map((r) => `<button class="chip" data-rx="${esc(r.rxcui)}" data-n="${esc(r.n)}">${esc(r.n)}</button>`).join("")
        : `<span class="lbl">جرّب:</span>` + cfList("try", ["بنادول", "بروفين", "أوجمنتين", "جلوكوفاج"]).slice(0, 8).map((n) => `<button class="chip" data-t="${n}">${n}</button>`).join("")}
    </div>
    <div class="stats">
      <div class="stat"><b id="stOm">0</b><span>دواء مسجّل في عُمان</span></div>
      <div class="stat"><b id="stSrc">0</b><span>جهات رقابية رسمية</span></div>
      <div class="stat"><b id="stVer" data-suf="%">0</b><span>جمل مطابقة للنشرة</span></div>
    </div>
  </section>
  <div class="ticker" aria-label="أدوية شائعة"><div class="row">${(() => { const T = cfList("ticker", TICK); return [...T, ...T]; })().map((n) => { const [a, b] = palOf(n); return `<button data-t="${n}"><i style="--c1:${a};--c2:${b}"></i>${n}</button>`; }).join("")}</div></div>
  <section class="wrap">
    ${p ? "" : `<div class="profcta rv"><div class="pi2">${i3("clipboard", 56)}</div><div><h3>ملفك الصحي يجعل الشرح لك أنت</h3><p>العمر، الحمل، والأمراض المزمنة مثل الكبد والكلى والضغط والسكري. مرة واحدة، ويُحفظ في جهازك فقط.</p></div><button class="btn pri" id="hpProf">أنشئ ملفي</button></div>`}
    <div class="feat">
      <div class="fcard rv" style="--g1:#14705f;--g2:#0d4f43"><div class="ft3">${i3("page", 64)}</div><h3>من النشرة الرسمية</h3><p>المعلومة من النشرة المعتمدة لدى الجهة الرقابية، لا من منتديات أو مواقع عامة.</p></div>
      <div class="fcard rv" style="--g1:#2e6fd8;--g2:#1e4fa8"><div class="ft3">${i3("search", 64)}</div><h3>كل جملة لها دليل</h3><p>زر «النشرة» بجانب كل معلومة يعرض النص الأصلي، والجملة التي لا دليل لها تُحذف تلقائياً.</p></div>
      <div class="fcard rv" style="--g1:#f5b14c;--g2:#e07b39"><div class="ft3">${i3("stethoscope", 64)}</div><h3>ما يخصك أنت</h3><p>الجرعة المكتوبة لعمرك، وتنبيهات تخص أمراضك المزمنة وأدويتك الأخرى.</p></div>
      <div class="fcard rv" style="--g1:#d0342c;--g2:#0f7a4a"><div class="ft3">${i3("pill", 64)}</div><h3>مسجّل في عُمان ${flag("om", 16)}</h3><p>الأسماء التجارية الموجودة في عُمان وأسعارها الرسمية، من قائمة وزارة الصحة العُمانية، ومعها السجل السعودي.</p></div>
    </div>
    <div class="srcbar rv"><span>وزارة الصحة العُمانية <em>قائمة الأدوية المسجلة وأسعارها</em></span><span>FDA <em>إدارة الغذاء والدواء الأمريكية</em></span><span>SFDA <em>هيئة الغذاء والدواء السعودية</em></span><span>RxNorm <em>المكتبة الوطنية للطب</em></span><span>DailyMed <em>النشرات الكاملة</em></span></div>
    <div class="how rv" style="margin-top:34px">
      <div><h2>كيف يعمل ترياق؟</h2><p>أربع خطوات، وكل خطوة لها مصدر معروف تقدر تتحقق منه.</p></div>
      <div class="steps" style="grid-template-columns:repeat(2,1fr)">
        <div class="step">${i3("camera", 44)}<b>1</b><span>نتعرف على المادة الفعالة من الاسم أو صورة العلبة.</span></div>
        <div class="step">${i3("page", 44)}<b>2</b><span>نجلب أحدث نشرة رسمية للمادة نفسها، بتاريخها ورقمها.</span></div>
        <div class="step">${i3("check", 44)}<b>3</b><span>نكتب الشرح بالعربية ونطابق كل جملة حرفياً مع النشرة.</span></div>
        <div class="step">${i3("stethoscope", 44)}<b>4</b><span>نطابق النشرة مع ملفك الصحي وأدوية بيتك، ونبيّن ما يخصك.</span></div>
      </div>
    </div>
  </section>`;
  // sections the admin turned off
  [["show_stats", ".hero .stats"], ["show_ticker", ".ticker"], ["show_profcta", ".profcta"], ["show_feat", ".feat"], ["show_src", ".srcbar"], ["show_how", ".how"]]
    .forEach(([k, s]) => { if (!cfOn(k)) $$(s).forEach((el) => el.remove()); });
  bindSearch();
  $$(".chip[data-t], .ticker button").forEach((b) => b.onclick = () => openTerm(b.dataset.t, b.dataset.t));
  $$(".chip[data-rx]").forEach((b) => b.onclick = () => (location.hash = `#/drug/${b.dataset.rx}?n=${encodeURIComponent(b.dataset.n)}`));
  const hp = $("#hpProf"); if (hp) hp.onclick = goProfile;
  countUp($("#stSrc"), 3, 900); countUp($("#stVer"), 100, 1600);
  omanData().then((d) => countUp($("#stOm"), d.meta.count || d.items.length, 1600)).catch(() => {});
}

/* ---------- DRUG PAGE ---------- */
const GROUPS = [
  ["uses", "دواعي الاستعمال", "target", "", "bullseye"],
  ["how", "طريقة الاستعمال والجرعة", "clock", "", "alarm"],
  ["avoid", "لا تستخدمه إذا", "ban", "danger", "noentry"],
  ["warnings", "تحذيرات مهمة", "alert", "warn", "warning"],
  ["side_serious", "أوقفه واطلب المساعدة فوراً إذا ظهر", "siren", "danger", "siren"],
  ["ask_doctor", "استشر الطبيب أو الصيدلي أولاً إذا", "chat", "", "stethoscope"],
  ["interactions", "تداخلات مع أدوية أخرى أو أطعمة", "link", "warn", "link"],
  ["side_common", "آثار جانبية شائعة", "pulse", "", "facethermo"],
  ["pregnancy", "الحمل والرضاعة", "baby", "", "pregnant"],
  ["special", "الأطفال وكبار السن وحالات خاصة", "users", "", "older"],
  ["overdose", "الجرعة الزائدة", "siren", "danger", "ambulance"],
  ["storage", "التخزين", "temp", "", "thermometer"],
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
    <div class="head"><div class="head-top"><div class="pill-ic">${i3("pill", 44)}</div><div style="flex:1">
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
    <p>${ing ? `المادة الفعالة: <span class="ltr">${esc(ing)}</span>. ` : ""}هذا الدواء غالباً غير مسوّق في الولايات المتحدة، فلا توجد له نشرة في قاعدة FDA. ترياق لا يكتب شرحاً من غير نشرة رسمية، فراجع النشرة الموجودة داخل العبوة أو اسأل الصيدلي. وتحت تجد تسجيله وسعره في عُمان والسعودية إن وُجد.</p></div></div>
    <div id="omanZone"></div>
    <div id="regZone"></div>
    <div style="margin-top:22px">${searchHTML(false)}</div></section>`;
  bindSearch();
  if (res?.ings?.length) { loadOman({ run: RUN }, res.ings, /^[a-z]/i.test(shown) ? shown : ""); loadReg({ run: RUN }, res.ings, /^[a-z]/i.test(shown) ? shown : ""); }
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
      <div class="art" aria-hidden="true">${capHTML(term)}<span class="tab"></span><span class="tab t2"></span></div>
      <div class="head-top"><div class="pill-ic">${i3("pill", 44)}</div><div style="flex:1;min-width:0">
        <h1 id="dName">${esc(display)}</h1>
        <div class="en ltr" style="text-align:right">${esc(title(term))}${res.brand ? ` · ${esc(res.brand)}` : ""}</div>
        <div class="badges">
          ${res.ings.map((i) => `<span class="badge ing ltr">${esc(title(i.name))}</span>`).join("")}
          <span class="badge ${isOtc ? "otc" : "rx"}">${isOtc ? "يصرف بدون وصفة (في أمريكا)" : "يصرف بوصفة طبية"}</span>
          ${route ? `<span class="badge">${esc(D.ROUTE_AR[route] || title(route))}</span>` : ""}
          <span class="badge om" id="omBadge" hidden></span>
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
    <div class="srcorder"><span class="lb">مصادر هذه الصفحة بالترتيب:</span>
      <span>${flag("om", 14)} 1. وزارة الصحة العُمانية <em>التسجيل والسعر</em></span>
      <span>${flag("sa", 14)} 2. هيئة الغذاء والدواء السعودية <em>الأسماء الخليجية</em></span>
      <span>${flag("us", 14)} 3. FDA الأمريكية <em>النشرة الكاملة</em></span></div>
    <div class="source">
      <div class="si">${flag("us", 20)}</div>
      <div><b>النشرة الكاملة: المعتمدة لدى FDA الأمريكية</b>
        <span><span class="ltr">${esc(title(o.brand_name?.[0] || term))}</span> — <span class="ltr">${esc(o.manufacturer_name?.[0] || "")}</span> · تاريخ النسخة <span class="ltr">${fmtDate(L.effective_time)}</span> ·
        <a href="${dailymed(L.set_id)}" target="_blank" rel="noopener">افتحها في DailyMed ↗</a></span></div>
      <span class="vchip" id="vchip" style="display:none"></span>
    </div>
    <nav class="dtabs" id="dtabs">
      <button data-go="omanZone">${flag("om", 14)} في عُمان</button><button data-go="you">${ic("user")} لك</button><button data-go="aiZone">${ic("doc")} الشرح</button><button data-go="ask">${ic("chat")} اسأل</button><button data-go="raw">${ic("layers")} النشرة</button>
    </nav>
    ${(rts.length > 1 || typeBtns || strBtns) ? `<div class="variants"><span>الشكل:</span>${variantBtns}${typeBtns}${strBtns}</div>` : ""}
    ${isOtc && st ? `<div class="alert blu" style="padding:12px 16px">${ic("pill")}<p>الجرعات في هذه النشرة لمنتج تركيزه <b class="ltr">${esc(st)} mg</b> في القرص أو الجرعة الواحدة. تأكد أن تركيز دوائك هو نفسه، وإذا كان مختلفاً اختر التركيز الصحيح من الأعلى.</p></div>` : ""}
    ${L.boxed_warning ? `<div class="alert red" id="boxed">${ic("alert")}<div><h4>تحذير مؤطّر من FDA (أعلى درجات التحذير)</h4><div id="boxedBody"><p class="ltr" style="text-align:left">${esc(txt(L.boxed_warning).slice(0, 700))}${txt(L.boxed_warning).length > 700 ? "…" : ""}</p></div></div></div>` : ""}
    <div id="omanZone" data-anchor></div>
    <div id="you" data-anchor></div>
    <div id="clockZone"></div>
    <div id="aiZone" data-anchor><div class="loading-ai"><span class="spin"></span><div>نكتب الشرح العربي ونطابق كل جملة مع نص النشرة… <span style="color:var(--mute)">(أول مرة قد تستغرق حتى دقيقة، وبعدها يفتح فوراً)</span></div></div></div>
    <div id="regZone"></div>
    <div class="ask" id="ask" data-anchor>
      <h3>${i3("speech", 36)} اسأل عن هذا الدواء</h3>
      <p class="d">نجيبك من النشرة الرسمية فقط، ومع الإجابة النص الذي اعتمدنا عليه. إذا لم تذكر النشرة الجواب نقول لك ذلك بوضوح.</p>
      <form class="askrow" id="askF"><input id="askQ" maxlength="300" placeholder="مثلاً: هل آخذه قبل الأكل أو بعده؟"><button class="btn pri">اسأل</button></form>
      <div class="chips">${["هل آخذه قبل الأكل أو بعده؟", "هل يسبب النعاس؟", "هل هو آمن أثناء الحمل؟", "ماذا أفعل إذا نسيت جرعة؟", "ما أقصى جرعة في اليوم؟"].map((q) => `<button class="chip" type="button">${q}</button>`).join("")}</div>
      <div id="askOut"></div>
    </div>
    <h2 class="h2">${ic("layers")} النص الأصلي للنشرة</h2><p>كما نشرته FDA، بدون أي تعديل. مفيد للصيدلي أو الطبيب، أو إذا حاب تتأكد بنفسك.</p>
    <div class="raw" id="raw" data-anchor>${D.SECTION_ORDER.filter((k) => L[k]).map((k) => `<details class="rs" id="raw-${k}"><summary>${esc(secName(k))} <small>${k.replace(/_/g, " ")}</small></summary><div class="body">${esc(txt(L[k]))}</div></details>`).join("")}</div>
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
    track("cabinet", { drug: String(display || "").slice(0, 80) });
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
  // tabs
  $$("#dtabs button").forEach((b) => b.onclick = () => { const t = $("#" + b.dataset.go); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); $$("#dtabs button").forEach((x) => x.classList.toggle("on", x === b)); });
  // explain + personal + gulf registry
  loadExplain(ctx);
  loadYou(ctx);
  const brandQ = res.brand || (AR_RE.test(display) ? arBrand(display) : display);
  loadOman(ctx, res.ings, brandQ);
  loadReg(ctx, res.ings, brandQ);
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
    const card = ([g, t, icon, tone, art]) => `<div class="sec ${tone}"><h3><span class="hi3">${i3(art, 34)}</span>${t}</h3>${bulletsHTML(r.groups[g])}</div>`;
    const has = GROUPS.filter(([g]) => r.groups[g]?.length);
    const top = has.filter(([g]) => g === "uses" || g === "how");
    const rest = has.filter(([g]) => g !== "uses" && g !== "how");
    zone.innerHTML = `<div class="fade">${top.map(card).join("")}<div class="cols">${rest.map(card).join("")}</div></div>`;
    bindCites(zone);
    if (!$("#clockZone")?.innerHTML) renderClock(ctx);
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
    return `<div class="sec ${tone}"><h3><span class="hi3">${i3(GROUPS.find((x) => x[0] === g)[4], 34)}</span>${t}<small>نص النشرة الأصلي</small></h3><div class="ltr" style="text-align:left;font-size:14.5px;line-height:1.7;color:var(--ink2);white-space:pre-line">${esc(short)}</div>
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
    track("ask", { drug: (parseHash().q.get("n") || "").slice(0, 80) });
    const r = await ai("ask", { set_id: setId, q }, 90000);
    if (!okTxt(r.answer_ar)) { r.answered = false; r.answer_ar = "تعذرت صياغة إجابة واضحة الآن. حاول إعادة صياغة السؤال، أو اسأل الصيدلي."; r.cites = []; }
    const cites = (r.cites || []).map((c) => { const i = ++QI; return `${citeBtn(c, i)}${quoteBox(c, i)}`; }).join("");
    out.innerHTML = `<div class="ans ${r.answered ? "" : "no"} fade"><div class="aq">${esc(q)}</div><div>${esc(r.answer_ar)}</div>${cites ? `<div style="margin-top:8px">${cites}</div>` : ""}</div>`;
    bindCites(out);
  } catch (e) {
    out.innerHTML = `<div class="ans no">${e.code === "rate" ? "وصلت إلى الحد المسموح من الأسئلة حالياً، حاول بعد قليل." : "تعذرت الإجابة الآن، حاول مرة أخرى."}</div>`;
  }
}

/* ---------- speech (ElevenLabs voice, streamed then stored on the server) ---------- */
let VOICE = null;
const speakBtnIdle = () => `${ic("sound")} اقرأ لي`;
function speakUi(state) {
  const b = $("#aSpeak"); if (!b) return;
  b.classList.toggle("speaking", state === "play");
  b.classList.toggle("busy", state === "load");
  b.innerHTML = state === "load" ? `<span class="spin"></span> نجهّز القراءة…`
    : state === "play" ? `<span class="eq"><i></i><i></i><i></i><i></i></span> إيقاف القراءة` : speakBtnIdle();
}
function stopSpeak() {
  if (VOICE) { try { VOICE.pause(); VOICE.removeAttribute("src"); VOICE.load(); } catch {} VOICE = null; }
  speakUi("idle");
}
function speak(ctx) {
  if (VOICE) { stopSpeak(); return; }
  const r = ctx.explain;
  if (!r || !r.set_id) return toast("انتظر حتى يكتمل الشرح العربي.");
  const a = new Audio(); VOICE = a;
  a.preload = "auto";
  a.src = `${FN}?op=tts&set_id=${encodeURIComponent(r.set_id)}`;
  speakUi("load");
  a.addEventListener("playing", () => { if (VOICE === a) speakUi("play"); });
  a.addEventListener("waiting", () => { if (VOICE === a) speakUi("load"); });
  a.addEventListener("ended", () => { if (VOICE === a) { VOICE = null; speakUi("idle"); } });
  a.addEventListener("error", () => {
    if (VOICE !== a) return;
    VOICE = null; speakUi("idle");
    toast("تعذّر تشغيل القراءة الصوتية الآن، حاول بعد قليل.");
  });
  a.play().catch(() => {});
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
  else $("#ix").innerHTML = cab.length ? `<div class="verdict ok"><div class="vi">${i3("box", 40)}</div><div><h3>أضف دواءً آخر لبدء الفحص</h3><p>الفحص يحتاج دواءين على الأقل.</p></div></div>`
    : `<div class="verdict ok" style="background:#fff;border-color:var(--line);color:var(--ink2)"><div class="vi" style="background:var(--pri-soft)">${i3("box", 40)}</div><div><h3>خزانتك فارغة</h3><p>ابحث عن دواء ثم اضغط «أضف إلى خزانتي».</p></div></div>`;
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
    ? `<div class="verdict ok fade"><div class="vi">${i3("check", 40)}</div><div><h3>لم نجد تنبيهات بين ${cab.length} أدوية (${pairs} ${pairs === 1 ? "تركيبة" : "تركيبات"})</h3><p>لا توجد مادة مكررة، ولا تذكر النشرات الرسمية تداخلاً بينها. هذا لا يعني أن الجمع آمن بالتأكيد، فاسأل الصيدلي.</p></div></div>`
    : `<div class="verdict ${hi ? "high" : mo ? "mod" : "ok"} fade"><div class="vi">${i3(hi ? "warning" : "clipboard", 40)}</div><div><h3>${hi ? `${hi} ${hi === 1 ? "تنبيه مهم" : "تنبيهات مهمة"}` : `${finds.length} ${finds.length === 1 ? "ملاحظة" : "ملاحظات"}`} في خزانتك</h3><p>راجعها مع الصيدلي أو الطبيب. لا توقف دواءً موصوفاً لك من نفسك.</p></div></div>`;
  const SEV = { high: "مهم", moderate: "متوسط", low: "بسيط", info: "للعلم" };
  ix.innerHTML = v + graphHTML(finds, cab) + finds.map((f) => {
    const evs = f.evidence.map((e) => `<div class="quote"><div class="qh"><span>نشرة <b>${esc(e.of)}</b> — قسم ${esc(secName(e.section))}</span></div><div class="qt">“${esc(e.quote)}”</div></div>`).join("");
    return `<div class="find fade"><div class="find-top"><span class="sev ${f.sev}">${SEV[f.sev]}</span><h4>${esc(f.title)}</h4></div>
      <div class="pair"><span>${esc(f.a.name)}</span>+<span>${esc(f.b.name)}</span></div>
      ${f.explain ? `<p class="ex">${esc(f.explain)}</p>` : ""}
      ${f.advice ? `<p class="adv">${ic("chat")}<span>${esc(f.advice)}</span></p>` : ""}
      ${evs ? `<div class="ev"><div style="font-size:13px;color:var(--mute)">الدليل من النص الرسمي:</div>${evs}</div>` : ""}</div>`;
  }).join("");
  bindGraph();
}

function graphHTML(finds, cab) {
  if (cab.length < 2) return "";
  const n = cab.length, W = 520, H = n > 4 ? 400 : 330, cx = W / 2, cy = H / 2 - 6, R = Math.min(W, H) / 2 - 62;
  const pos = cab.map((m, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
  const idx = (m) => cab.indexOf(m);
  const rank = { high: 3, moderate: 2, low: 1, info: 0 };
  const best = {};
  for (const f of finds) { const k = [idx(f.a), idx(f.b)].sort().join("-"); if (!best[k] || rank[f.sev] > rank[best[k]]) best[k] = f.sev; }
  const edges = Object.entries(best).map(([k, sev]) => { const [i, j] = k.split("-").map(Number); const [x1, y1] = pos[i], [x2, y2] = pos[j];
    return `<line class="edge ${sev}" data-a="${i}" data-b="${j}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
  const nodes = cab.map((m, i) => { const [x, y] = pos[i]; const [c1, c2] = palOf(m.en || m.name); const nm = m.name.length > 16 ? m.name.slice(0, 15) + "…" : m.name;
    return `<g class="node" data-i="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="26"/>
      <rect x="${x - 14}" y="${y - 6}" width="28" height="12" rx="6" fill="${c1}"/><rect x="${x}" y="${y - 6}" width="14" height="12" rx="6" fill="${c2}" stroke="${c1}" stroke-width="1"/>
      <text x="${x}" y="${y + 52}">${esc(nm)}</text></g>`; }).join("");
  return `<div class="graph fade" id="graph"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="خريطة التداخلات">${edges}${nodes}</svg>
    <div class="legend"><span><i style="background:#d92d20"></i>مهم</span><span><i style="background:#f79009"></i>متوسط</span><span><i style="background:#2e90fa"></i>بسيط</span><span>اضغط على دواء لتمييز تداخلاته</span></div></div>`;
}
function bindGraph() {
  const g = $("#graph"); if (!g) return;
  g.addEventListener("click", (e) => {
    const nd = e.target.closest(".node"); const sel = nd && !nd.classList.contains("sel") ? nd.dataset.i : null;
    $$(".node", g).forEach((x) => x.classList.toggle("sel", x.dataset.i === sel));
    g.classList.toggle("dim", sel !== null);
    $$(".edge", g).forEach((x) => x.classList.toggle("hl", sel !== null && (x.dataset.a === sel || x.dataset.b === sel)));
  });
}

/* ---------- ABOUT ---------- */
function aboutPage() {
  app.innerHTML = `<section class="wrap page fade"><div class="prose">
    <h1>من أين تأتي المعلومات؟</h1>
    <p>ترياق لا يكتب أي معلومة دوائية من غير مصدر. كل ما تراه مأخوذ من مصادر حكومية رسمية، ويمكنك الرجوع إلى نصه الأصلي بضغطة.</p>
    <div class="srcs">
      <a href="https://open.fda.gov/apis/drug/label/" target="_blank" rel="noopener">${ic("doc")}<div><b>نشرات الأدوية الرسمية — openFDA</b><span>النشرات المعتمدة (Structured Product Labeling) التي تقدمها الشركات لإدارة الغذاء والدواء الأمريكية، وتُحدَّث يومياً.</span></div></a>
      <a href="https://dailymed.nlm.nih.gov/" target="_blank" rel="noopener">${ic("link")}<div><b>DailyMed — المكتبة الوطنية الأمريكية للطب</b><span>لكل نشرة نعرض رابطها في DailyMed لتقرأها كاملة كما نُشرت.</span></div></a>
      <a href="https://www.sfda.gov.sa/en/drugs-list" target="_blank" rel="noopener">${ic("globe")}<div><b>سجل الأدوية — الهيئة العامة للغذاء والدواء السعودية (SFDA)</b><span>الأسماء التجارية المسجلة في السعودية، التركيز، السعر، وطريقة الصرف (بوصفة أو بدون)، ونعرضها مع كل دواء.</span></div></a>
      <a href="https://moh.gov.om/media/ns4p1sgi/guide-for-reporting-adverse-drug-reactions-quality-problems.pdf" target="_blank" rel="noopener">${ic("shield")}<div><b>وزارة الصحة العُمانية — مركز سلامة الدواء</b><span>«قائمة المستحضرات الصيدلانية المسجلة وأسعارها» الرسمية (تحديث 01-12-2026): نعرض منها مع كل دواء الأسماء التجارية المسجلة في عُمان وسعرها المعتمد بالريال العُماني. ومن المركز نفسه تقدر تبلغ عن أي عرض جانبي.</span></div></a>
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
const onPick = async (e) => {
  for (const f of [...e.target.files].slice(0, 3 - camImgs.length)) { try { camImgs.push(await shrink(f)); } catch {} }
  e.target.value = "";
  paintThumbs();
};
$("#camIn").addEventListener("change", onPick);
$("#galIn").addEventListener("change", onPick);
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
    track("scan", { drug: String(r.brand || "").slice(0, 80) });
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
const APP_VERSION = "18";
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
}
// phones keep old copies: if the published version is newer, drop the caches and reload once
fetch("version.txt?t=" + Date.now(), { cache: "no-store" }).then((r) => r.ok ? r.text() : "").then(async (v) => {
  v = v.trim();
  if (!v || v === APP_VERSION || sessionStorage.getItem("tq_reloaded") === v) return;
  sessionStorage.setItem("tq_reloaded", v);
  try { for (const k of await caches.keys()) await caches.delete(k); } catch {}
  location.replace(location.pathname + "?v=" + v + location.hash);
}).catch(() => {});
applyCfg();
aiReady();
go();
loadCfg();
})();
