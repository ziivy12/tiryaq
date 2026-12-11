/* ترياق — لوحة التحكم */
(() => {
"use strict";
const RPC = "https://ndivzngrcfqasrrnbqpc.supabase.co/rest/v1/rpc/";
const SBK = "sb_publishable_MTvYpnPzklb7ZXlTWj15VA_6vOChQQ0";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const TK = "tq_admin_token";
let token = localStorage.getItem(TK) || "";

async function rpc(fn, args = {}) {
  const r = await fetch(RPC + fn, { method: "POST", headers: { apikey: SBK, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error("net " + r.status);
  const j = await r.json();
  if (j && j.error === "AUTH") { logout(true); throw new Error("auth"); }
  return j;
}
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), 2600); }

/* ---------- login ---------- */
$("#lform").onsubmit = async (e) => {
  e.preventDefault();
  const pin = $("#pin").value.trim(), btn = $("#lbtn"), err = $("#lerr");
  if (!/^\d{4,8}$/.test(pin)) { err.textContent = "اكتب الرمز بالأرقام"; return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; err.textContent = "";
  try {
    const r = await rpc("tiryaq_admin_login", { p_pin: pin });
    if (r.token) { token = r.token; localStorage.setItem(TK, token); localStorage.setItem("tq_admin", "1"); start(); }
    else err.textContent = r.error === "LOCKED" ? "محاولات كثيرة خاطئة. حاول بعد 15 دقيقة." : "الرمز غير صحيح";
  } catch { err.textContent = "تعذر الاتصال. تأكد من الإنترنت."; }
  btn.disabled = false; btn.textContent = "دخول"; $("#pin").value = "";
};
function logout(silent) {
  localStorage.removeItem(TK); token = "";
  $("#panel").classList.add("hide"); $("#login").classList.remove("hide");
  if (silent) $("#lerr").textContent = "انتهت الجلسة، ادخل مرة ثانية";
}

/* ---------- tabs ---------- */
let TAB = "stats";
$$("#tabs button").forEach((b) => b.onclick = () => showTab(b.dataset.t));
function showTab(t) {
  TAB = t;
  $$("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
  ["stats", "edit", "sec"].forEach((x) => $("#t-" + x).classList.toggle("hide", x !== t));
  $("#savebar").classList.toggle("hide", t !== "edit");
  if (t === "edit" && !EDIT_LOADED) loadCfg();
  scrollTo({ top: 0 });
}

/* ---------- stats ---------- */
const OMAN = "Asia/Muscat";
const dstr = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: OMAN, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const addDays = (s, n) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const arDate = (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${AR_MONTHS[m - 1]} ${y}`; };
let RANGE = "7", CF = "", CT = "";
function rangeDates(r) {
  const t = dstr(new Date()), [y, m] = t.split("-");
  switch (r) {
    case "today": return [t, t];
    case "yday": { const p = addDays(t, -1); return [p, p]; }
    case "7": return [addDays(t, -6), t];
    case "30": return [addDays(t, -29), t];
    case "month": return [`${y}-${m}-01`, t];
    case "lmonth": { const e = addDays(`${y}-${m}-01`, -1); return [e.slice(0, 8) + "01", e]; }
    case "year": return [`${y}-01-01`, t];
    default: return [CF || t, CT || t];
  }
}
$$("#range button").forEach((b) => b.onclick = () => {
  $$("#range button").forEach((x) => x.classList.toggle("on", x === b));
  RANGE = b.dataset.r;
  $("#custom").classList.toggle("hide", RANGE !== "custom");
  if (RANGE === "custom") { const [a, z] = rangeDates("7"); $("#dFrom").value ||= a; $("#dTo").value ||= z; return; }
  loadStats();
});
$("#dGo").onclick = () => {
  CF = $("#dFrom").value; CT = $("#dTo").value;
  if (!CF || !CT) return toast("اختر التاريخين");
  if (CF > CT) [CF, CT] = [CT, CF];
  loadStats();
};
$("#refresh").onclick = () => loadStats();

const LBL = {
  dev: { mobile: "جوال", tablet: "تابلت", desktop: "كمبيوتر", "?": "غير معروف" },
  pages: { home: "الرئيسية والبحث", drug: "صفحات الأدوية", cabinet: "خزانتي", profile: "ملفي الصحي", about: "المصادر" },
  ref: { direct: "مباشر (رابط محفوظ أو مكتوب)" },
};
const REFN = (k) => {
  if (LBL.ref[k]) return LBL.ref[k];
  const m = [[/instagram/, "إنستغرام"], [/whatsapp|wa\.me/, "واتساب"], [/google/, "بحث Google"], [/bing/, "بحث Bing"], [/t\.co|twitter|x\.com/, "إكس (تويتر)"],
    [/facebook|fb\./, "فيسبوك"], [/tiktok/, "تيك توك"], [/snapchat/, "سناب شات"], [/youtube/, "يوتيوب"], [/telegram|t\.me/, "تيليجرام"]].find(([re]) => re.test(k));
  return m ? m[1] : k;
};
let regionAr; try { regionAr = new Intl.DisplayNames(["ar"], { type: "region" }); } catch {}
const COUNTRY = (k) => k === "?" ? "غير معروف" : (regionAr ? regionAr.of(k) : k);

function bars(el, rows, { name = (k) => k, flag = false, empty = "لا توجد بيانات بعد" } = {}) {
  const box = $(el);
  if (!rows || !rows.length) { box.innerHTML = `<div class="empty">${empty}</div>`; return; }
  const max = Math.max(...rows.map((r) => r[1]), 1), tot = rows.reduce((s, r) => s + r[1], 0);
  box.innerHTML = rows.map(([k, v]) => `<div class="row" title="${esc(name(k))}: ${fmt(v)}">
      <span class="fill" style="width:${Math.max(3, (v / max) * 100)}%"></span>
      ${flag && k !== "?" ? `<img class="fl" src="https://flagcdn.com/w40/${esc(String(k).toLowerCase())}.png" alt="" loading="lazy">` : ""}
      <span class="k">${esc(name(k))}</span><span class="v num">${fmt(v)}</span><small style="color:var(--mute);min-width:36px;text-align:left" class="num">${Math.round((v / tot) * 100)}%</small>
    </div>`).join("");
}

function chart(series, monthly) {
  const box = $("#chart"), tip = $("#tip");
  $("#chartT").textContent = monthly ? "الزوار شهرياً" : "الزوار يومياً";
  box.querySelector("svg")?.remove();
  if (!series || !series.length) return;
  const W = 1000, H = 240, P = { t: 14, r: 8, b: 26, l: 40 };
  const n = series.length, maxU = Math.max(...series.map((s) => s[1]), 1), maxV = Math.max(...series.map((s) => s[2]), 1);
  const top = niceMax(Math.max(maxU, maxV));
  const cw = (W - P.l - P.r) / n, bw = Math.max(2, Math.min(38, cw * 0.62));
  const y = (v) => P.t + (H - P.t - P.b) * (1 - v / top);
  // RTL reading: oldest on the right
  const x = (i) => W - P.r - cw * (i + 0.5);
  let g = "";
  for (let k = 0; k <= 5; k++) { const v = (top / 5) * k, yy = y(v); g += `<line class="gl" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/><text x="${P.l - 6}" y="${yy + 4}" text-anchor="end">${fmt(Math.round(v))}</text>`; }
  const every = Math.ceil(n / (innerWidth < 640 ? 6 : 12));
  series.forEach((s, i) => {
    const h = H - P.b - y(s[1]);
    g += `<rect class="bar-r" data-i="${i}" x="${x(i) - bw / 2}" y="${y(s[1])}" width="${bw}" height="${Math.max(h, s[1] ? 2 : 0)}" rx="${Math.min(5, bw / 3)}"/>`;
    if (i % every === 0 || i === n - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${monthly ? AR_MONTHS[+s[0].slice(5, 7) - 1] : +s[0].slice(8, 10) + "/" + +s[0].slice(5, 7)}</text>`;
  });
  const pts = series.map((s, i) => `${x(i)},${y(s[2])}`).join(" ");
  g += `<polyline class="vline" points="${pts}"/>`;
  series.forEach((s, i) => { g += `<rect data-i="${i}" x="${x(i) - cw / 2}" y="${P.t}" width="${cw}" height="${H - P.t - P.b}" fill="transparent"/>`; });
  box.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}</svg>`);
  const svg = box.querySelector("svg");
  const show = (e) => {
    const t = e.target.closest("[data-i]"); if (!t) { tip.style.opacity = 0; return; }
    const s = series[+t.dataset.i], rb = box.getBoundingClientRect();
    tip.innerHTML = `${monthly ? AR_MONTHS[+s[0].slice(5, 7) - 1] + " " + s[0].slice(0, 4) : arDate(s[0])}<br>${fmt(s[1])} زائر · ${fmt(s[2])} صفحة`;
    const cx = ((x(+t.dataset.i)) / W) * rb.width;
    tip.style.left = Math.min(rb.width - 70, Math.max(70, cx)) + "px";
    tip.style.top = (y(s[1]) / H) * rb.height + "px"; tip.style.opacity = 1;
  };
  svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
  svg.addEventListener("pointerleave", () => (tip.style.opacity = 0));
}
function niceMax(v) { if (v <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

function hours(rows) {
  const box = $("#lHours"), a = Array(24).fill(0);
  (rows || []).forEach(([h, n]) => (a[h] = n));
  const max = Math.max(...a);
  if (!max) { box.innerHTML = `<div class="empty">لا توجد بيانات بعد</div>`; return; }
  const pk = a.indexOf(max);
  const hl = (h) => { const p = h < 12 ? "ص" : "م"; const x = h % 12 || 12; return `${x} ${p}`; };
  box.innerHTML = `<div class="hours">${a.map((n, h) => `<div class="${h === pk ? "pk" : ""}" style="height:${Math.max(2, (n / max) * 100)}%" title="${hl(h)}: ${fmt(n)} زيارة"></div>`).join("")}</div>
    <div class="hlab">${a.map((_, h) => `<span>${h % 6 === 0 ? h : ""}</span>`).join("")}</div>
    <div style="margin-top:10px;font-size:14px">أكثر وقت: <b>${hl(pk)} – ${hl((pk + 1) % 24)}</b></div>`;
}

let LOADING = false;
async function loadStats() {
  if (LOADING) return; LOADING = true;
  const [f, t] = rangeDates(RANGE);
  $("#rangeLbl").textContent = f === t ? arDate(f) : `من ${arDate(f)} إلى ${arDate(t)}`;
  $("#refresh").innerHTML = '<span class="spin"></span>';
  try {
    const s = await rpc("tiryaq_admin_stats", { p_token: token, p_from: f, p_to: t });
    $("#kLive").textContent = fmt(s.live); $("#kToday").textContent = fmt(s.today); $("#kMonth").textContent = fmt(s.month);
    $("#kYear").textContent = fmt(s.year); $("#kTotal").textContent = fmt(s.total);
    $("#kFirst").textContent = s.first ? "زائر منذ " + arDate(dstr(new Date(s.first))) : "زائر";
    $("#mVis").textContent = fmt(s.visitors); $("#mSes").textContent = fmt(s.visits); $("#mViews").textContent = fmt(s.views);
    $("#mNew").textContent = fmt(s.newv); $("#mNewL").textContent = s.visitors ? `زائر جديد (${Math.round((s.newv / s.visitors) * 100)}%)` : "زائر جديد";
    const A = s.actions || {};
    $("#mSearch").textContent = fmt(A.search); $("#mScan").textContent = fmt(A.scan); $("#mAsk").textContent = fmt(A.ask); $("#mCab").textContent = fmt(A.cabinet);
    chart(s.series, t > addDays(f, 62));
    bars("#lDrugs", s.drugs, { empty: "لم تُفتح صفحة دواء في هذه الفترة" });
    bars("#lTerms", s.terms, { empty: "لا يوجد بحث في هذه الفترة" });
    bars("#lRef", s.ref, { name: REFN });
    bars("#lDev", s.dev, { name: (k) => LBL.dev[k] || k });
    $("#lApp").innerHTML = s.visitors ? `<div class="row"><span class="fill" style="width:${Math.max(3, (s.appv / s.visitors) * 100)}%;background:#fff3dc"></span><span class="k">يستخدمونه كتطبيق على الشاشة الرئيسية</span><span class="v num">${fmt(s.appv)}</span></div>` : "";
    bars("#lOs", s.os, { name: (k) => (k === "other" || k === "?" ? "أخرى" : k) });
    bars("#lBr", s.br, { name: (k) => (k === "other" || k === "?" ? "أخرى" : k) });
    bars("#lCountry", s.country, { name: COUNTRY, flag: true });
    bars("#lPages", s.pages, { name: (k) => LBL.pages[k] || k });
    hours(s.hours);
  } catch (e) { if (e.message !== "auth") toast("تعذر جلب الإحصائيات"); }
  $("#refresh").textContent = "↻ تحديث"; LOADING = false;
}
// live counter refresh
setInterval(async () => {
  if (!token || TAB !== "stats" || document.hidden) return;
  try { const t = dstr(new Date()); const s = await rpc("tiryaq_admin_stats", { p_token: token, p_from: t, p_to: t }); $("#kLive").textContent = fmt(s.live); $("#kToday").textContent = fmt(s.today); } catch {}
}, 60000);

/* ---------- editor ---------- */
let SAVED = {}, DRAFT = {}, EDIT_LOADED = false;
const DEF_ON = new Set($$("[data-k][data-def]").map((i) => i.dataset.k));
async function loadCfg() {
  try {
    const r = await rpc("tiryaq_admin_cfg", { p_token: token });
    SAVED = r.cfg || {}; DRAFT = JSON.parse(JSON.stringify(SAVED)); EDIT_LOADED = true;
    fillForm(); dirty();
    $("#saveSt").textContent = r.updated ? "آخر نشر: " + new Date(r.updated).toLocaleString("ar-OM", { timeZone: OMAN, dateStyle: "medium", timeStyle: "short" }) : "لا توجد تغييرات";
  } catch (e) { if (e.message !== "auth") toast("تعذر جلب الإعدادات"); }
}
function fillForm() {
  $$("#edForm [data-k]").forEach((el) => {
    const k = el.dataset.k;
    if (el.type === "checkbox") el.checked = DEF_ON.has(k) ? DRAFT[k] !== false : DRAFT[k] === true;
    else el.value = DRAFT[k] ?? "";
  });
  $$("[data-pick]").forEach((g) => { const k = g.dataset.pick, v = DRAFT[k] || (k === "theme" ? "green" : "info"); $$("button", g).forEach((b) => b.classList.toggle("on", b.dataset.v === v)); });
  sendPreview();
}
$$("#edForm [data-k]").forEach((el) => {
  el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
    const k = el.dataset.k;
    if (el.type === "checkbox") { if (DEF_ON.has(k)) { if (el.checked) delete DRAFT[k]; else DRAFT[k] = false; } else DRAFT[k] = el.checked; }
    else { const v = el.value; if (v.trim()) DRAFT[k] = v; else delete DRAFT[k]; }
    dirty(); sendPreview();
  });
});
$$("[data-pick]").forEach((g) => $$("button", g).forEach((b) => b.onclick = () => {
  DRAFT[g.dataset.pick] = b.dataset.v; $$("button", g).forEach((x) => x.classList.toggle("on", x === b)); dirty(); sendPreview();
}));
const same = (a, b) => JSON.stringify(sortObj(a)) === JSON.stringify(sortObj(b));
const sortObj = (o) => Object.keys(o).sort().reduce((r, k) => ((r[k] = o[k]), r), {});
function dirty() {
  const d = !same(DRAFT, SAVED), st = $("#saveSt");
  st.classList.toggle("dirty", d);
  if (d) st.textContent = "تغييرات غير منشورة";
  $("#save").disabled = !d; $("#undo").disabled = !d;
}
let pvT;
function sendPreview() {
  clearTimeout(pvT);
  pvT = setTimeout(() => { try { $("#pv").contentWindow.postMessage({ type: "tq-preview", cfg: { ...DRAFT, _u: "preview" } }, location.origin); } catch {} }, 120);
}
$("#pv").addEventListener("load", () => { try { $("#pv").contentWindow.location.hash = "#/"; } catch {} setTimeout(sendPreview, 300); });
$("#save").onclick = async () => {
  if (DRAFT.ann_on && !(DRAFT.ann_text || "").trim()) return toast("اكتب نص الإعلان أو أطفئه");
  if (DRAFT.ann_link && !/^https?:\/\//.test(DRAFT.ann_link)) return toast("الرابط لازم يبدأ بـ https://");
  const b = $("#save"); b.disabled = true; b.innerHTML = '<span class="spin"></span> جارٍ النشر';
  try {
    const r = await rpc("tiryaq_admin_save", { p_token: token, p_cfg: DRAFT });
    if (r.ok) { SAVED = JSON.parse(JSON.stringify(DRAFT)); dirty(); $("#saveSt").textContent = "تم النشر ✓ يظهر للزوار عند فتح الموقع"; toast("تم الحفظ والنشر"); }
    else toast("ما انحفظت التغييرات");
  } catch (e) { if (e.message !== "auth") toast("تعذر الحفظ، حاول مرة ثانية"); }
  b.textContent = "حفظ ونشر"; dirty();
};
$("#undo").onclick = () => { DRAFT = JSON.parse(JSON.stringify(SAVED)); fillForm(); dirty(); toast("رجعنا لآخر نسخة منشورة"); };
$("#reset").onclick = () => {
  if (!confirm("ترجع كل النصوص والأقسام والألوان للشكل الأصلي؟ (ما تنشر إلا إذا ضغطت حفظ ونشر)")) return;
  DRAFT = {}; fillForm(); dirty();
};
$("#pvOpen").onclick = () => { $("#prev").classList.add("open"); sendPreview(); };
$("#pvClose").onclick = () => $("#prev").classList.remove("open");
$("#prev").addEventListener("click", (e) => { if (e.target.id === "prev") $("#prev").classList.remove("open"); });
addEventListener("beforeunload", (e) => { if (EDIT_LOADED && !same(DRAFT, SAVED)) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- security ---------- */
$("#pSave").onclick = async () => {
  const o = $("#pOld").value.trim(), n = $("#pNew").value.trim(); $("#pErr").textContent = ""; $("#pOk").textContent = "";
  if (!/^\d{6,8}$/.test(n)) { $("#pErr").textContent = "الرمز الجديد من 6 إلى 8 أرقام"; return; }
  try {
    const r = await rpc("tiryaq_admin_pin", { p_token: token, p_old: o, p_new: n });
    if (r.ok) { $("#pOk").textContent = "تم تغيير الرمز ✓"; $("#pOld").value = $("#pNew").value = ""; }
    else $("#pErr").textContent = r.error === "PIN" ? "الرمز الحالي غير صحيح" : "الرمز الجديد غير مقبول";
  } catch (e) { if (e.message !== "auth") $("#pErr").textContent = "تعذر الاتصال"; }
};
$("#noCount").onchange = (e) => { if (e.target.checked) localStorage.setItem("tq_admin", "1"); else localStorage.removeItem("tq_admin"); toast(e.target.checked ? "زياراتك من هذا الجهاز لن تُحسب" : "زياراتك من هذا الجهاز ستُحسب"); };
$("#out1").onclick = async () => { try { await rpc("tiryaq_admin_logout", { p_token: token, p_all: false }); } catch {} logout(); };
$("#outAll").onclick = async () => {
  if (!confirm("تسجيل الخروج من كل الأجهزة؟")) return;
  try { await rpc("tiryaq_admin_logout", { p_token: token, p_all: true }); } catch {} logout();
};

/* ---------- boot ---------- */
function start() {
  $("#login").classList.add("hide"); $("#panel").classList.remove("hide");
  $("#noCount").checked = localStorage.getItem("tq_admin") === "1";
  showTab("stats"); loadStats();
}
if (token) start(); else setTimeout(() => $("#pin").focus(), 200);
})();
