(function () {
  "use strict";
  const data = window.sapWatchData;
  const tdr = window.sapTdrSchedule;
  const S = window.sapScopeTools;
  const $ = (q, r) => (r || document).querySelector(q);
  const $$ = (q, r) => Array.from((r || document).querySelectorAll(q));
  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  // ---------- dates ----------
  const DAY = 86400000;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const pd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const fmt = (d, o) => new Intl.DateTimeFormat("en-AU", o || { weekday: "short", day: "numeric", month: "short" }).format(d);
  const fmtL = (d) => new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const icsd = (d) => iso(d).replace(/-/g, "");
  function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / DAY + 1) / 7); }
  const prevWed = (d) => { let x = add(d, -1); while (x.getDay() !== 3) x = add(x, -1); return x; };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const halfOf = (d) => d.getFullYear() + " H" + (d.getMonth() < 6 ? 1 : 2);

  // ---------- tabs ----------
  const parts = { watch: $("#watch"), refresh: $("#refresh") };
  function showTab(name) {
    if (!parts[name]) name = "watch";
    Object.entries(parts).forEach(([k, el]) => el.classList.toggle("on", k === name));
    $$(".tabs a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.tab === name) || (a.dataset.tab === name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    window.scrollTo({ top: 0 });
  }
  window.addEventListener("hashchange", () => showTab(location.hash.replace("#", "")));
  showTab(location.hash.replace("#", "") || "watch");
  $$("[data-x]").forEach((b) => b.addEventListener("click", () => { $$("details.sec", b.closest(".part")).forEach((d) => { d.open = b.dataset.x === "open"; }); }));

  // ---------- half-year calendar (SAP layout) ----------
  const ICON_WRENCH = '<svg viewBox="0 0 24 24"><path d="M22.7 19 13.6 9.9c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>';
  const ICON_HOUR = '<svg viewBox="0 0 24 24"><path d="M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5-4-4V4h8v3.5l-4 4z"/></svg>';
  const RH = 24, GAP = 1;
  function renderHalfYear(el, year, half, opt) {
    const m0 = half === 1 ? 0 : 6;
    const q = half === 1 ? ["Q1", "Q2"] : ["Q3", "Q4"];
    let html = `<div class="qrow"><div class="q">${year} ${q[0]}</div><div class="q">${year} ${q[1]}</div></div><div class="mrow">`;
    for (let i = 0; i < 6; i++) html += `<div class="m">${MONTHS[m0 + i]}</div>`;
    html += `</div><div class="hrow">`;
    for (let i = 0; i < 6; i++) html += `<div class="h"><span>CW</span><span>Day</span><span>${esc(opt.colLabel || "TDR")}</span></div>`;
    html += `</div><div class="brow" style="--rh:${RH}px">`;
    let anyBlock = false;
    for (let i = 0; i < 6; i++) {
      const mi = m0 + i, nd = new Date(year, mi + 1, 0).getDate(), first = new Date(year, mi, 1), last = new Date(year, mi, nd);
      let cw = "", dd = "", ev = "";
      let shade = false, lastWk = -1;
      for (let d = 1; d <= nd; d++) {
        const dt = new Date(year, mi, d), wk = isoWeek(dt), dow = dt.getDay();
        if (wk !== lastWk) { shade = !shade; lastWk = wk; }
        cw += `<span class="cw${shade ? " b" : ""}">${dow === 1 || d === 1 ? wk : ""}</span>`;
        dd += `<button type="button" class="d${dow === 0 || dow === 6 ? " we" : ""}${same(dt, today) ? " today" : ""}" data-date="${iso(dt)}" title="${fmtL(dt)}">${d}</button>`;
      }
      const pos = (a, b) => { const s = a < first ? first : a, e = b > last ? last : b; const top = (s.getDate() - 1) * (RH + GAP), h = (e.getDate() - s.getDate() + 1) * (RH + GAP) - GAP; return `top:${top}px;height:${h}px`; };
      (opt.periods || []).forEach((p) => { if (p.end < first || p.start > last) return; anyBlock = true; ev += `<div class="per ${p.kind === "release-upgrade-period" ? "rup" : "mp"}" style="${pos(p.start, p.end)}" title="${esc(p.label)}: ${fmt(p.start)} to ${fmt(p.end)}">${p.kind === "release-upgrade-period" ? ICON_HOUR : ICON_WRENCH}<span>${esc(p.label)}</span></div>`; });
      const inMonth = (opt.blocks || []).filter((b) => !(b.end < first || b.start > last)).sort((a, b) => a.start - b.start || a.end - b.end);
      const lanes = []; inMonth.forEach((b) => { let l = lanes.findIndex((end) => end < b.start); if (l < 0) { l = lanes.length; lanes.push(b.end); } else lanes[l] = b.end; b._lane = l; });
      inMonth.forEach((b) => { const grp = inMonth.filter((o) => !(o.end < b.start || o.start > b.end)); b._n = Math.max(...grp.map((o) => o._lane)) + 1; });
      inMonth.forEach((b) => { anyBlock = true; const days = (b.end - b.start) / DAY + 1; const w = 100 / b._n; const side = b._n > 1 ? `left:calc(${b._lane * w}% + 3px);right:auto;width:calc(${w}% - 6px);` : ""; ev += `<button type="button" class="ev ${b.kind}${b.end < today ? " past" : ""}${days < 2 ? " short" : ""}" data-id="${esc(b.id)}" aria-pressed="${opt.selectedId === b.id}" style="${pos(b.start, b.end)};${side}" title="${esc(b.title)}">${days >= 2 && b._n === 1 ? '<span class="chk">&#10003;</span>' : ""}<span>${esc(b.label)}</span></button>`; });
      html += `<div class="mon"><div class="cwcol">${cw}</div><div class="dcol">${dd}</div><div class="ecol" style="height:${nd * (RH + GAP) - GAP}px">${ev}</div></div>`;
    }
    html += `</div>`;
    el.innerHTML = html;
    if (!anyBlock && opt.emptyText) el.querySelector(".brow").insertAdjacentHTML("beforeend", `<div class="empty" style="position:relative;grid-column:1/-1;padding:18px">${esc(opt.emptyText)}</div>`);
    $$(".ev", el).forEach((b) => b.addEventListener("click", () => opt.onPick && opt.onPick(b.dataset.id)));
    $$(".d", el).forEach((b) => b.addEventListener("click", () => opt.onDay && opt.onDay(pd(b.dataset.date))));
  }
  function segPicker(el, options, value, onChange) {
    el.innerHTML = options.map((o) => `<button type="button" data-v="${esc(o)}" aria-pressed="${o === value}">${esc(o)}</button>`).join("");
    $$("button", el).forEach((b) => b.addEventListener("click", () => { $$("button", el).forEach((x) => x.setAttribute("aria-pressed", x === b)); onChange(b.dataset.v); }));
  }
  const halfParts = (h) => { const [y, hh] = h.split(" H"); return [Number(y), Number(hh)]; };

  // ---------- scope (customer-specific marks) ----------
  let scope = null;
  try { const s = localStorage.getItem("mw-scope"); if (s) scope = JSON.parse(s); } catch (e) { scope = null; }
  function saveScope() { try { if (scope) localStorage.setItem("mw-scope", JSON.stringify(scope)); else localStorage.removeItem("mw-scope"); } catch (e) { /* storage unavailable */ } }
  const mark = (component) => { if (!scope || !scope.items.length) return null; return S.impact(component, scope); };

  // ---------- maintenance watch ----------
  const catLabel = { upgrade: "Upgrade", maintenance: "Maintenance / hotfix", change: "Online software change", prep: "Technical prep" };
  const shortLabel = (e) => {
    if (e.hotfixCollection) return e.hotfixCollection.code;
    const t = e.title;
    if (e.category === "change") return "Online change";
    if (e.category === "maintenance") return /post/i.test(t) ? "Post-upgrade hotfix" : "Maint. / hotfix";
    if (e.category === "upgrade") { if (/test/i.test(t)) return "Test upgrade"; if (/starter/i.test(t)) return "Starter upgrade"; if (/development/i.test(t)) return "Dev upgrade"; if (/production/i.test(t)) return "Prod upgrade"; if (/backup/i.test(t)) return "Backup upgrade"; return "Upgrade"; }
    if (/hana/i.test(t)) return "HANA prep"; if (/planning/i.test(t)) return "APJ planning"; return "Prep";
  };
  const events = data.events.map((e) => { const s = new Date(e.start), en = new Date(e.end); const sd = new Date(s.getFullYear(), s.getMonth(), s.getDate()); let ed = new Date(en.getFullYear(), en.getMonth(), en.getDate()); if (en.getHours() === 0 && en.getMinutes() === 0 && ed > sd) ed = add(ed, -1); return { ...e, sd, ed, startDate: s, endDate: en }; });
  const nextEvent = () => events.find((e) => e.endDate >= new Date()) || events[events.length - 1];
  let mwDay = null, mwSel = nextEvent().id, mwHalf = halfOf(nextEvent().sd), mwView = "cal", mwFilter = "all";
  const halves = Array.from(new Set(events.map((e) => halfOf(e.sd)))).sort();
  if (!halves.includes("2027 H1")) halves.push("2027 H1");

  function renderWatchFacts() {
    const n = nextEvent();
    const hf = events.find((e) => e.hotfixCollection);
    const hits = scope && hf ? hf.hotfixCollection.corrections.filter((c) => S.impact(c.component, scope).status === "hit").length : null;
    $("#mwLine").innerHTML = `Next window: <b>${esc(n.title)}</b>, ${esc(n.displayTime)}.${hf ? ` Latest hotfix collection ${esc(hf.hotfixCollection.code)}, ${hf.hotfixCollection.correctionCount} corrections` + (scope ? `, <span class="you">${hits} likely affecting your scope</span>` : "") + "." : ""}`;
    $("#sourceChecked").textContent = data.sourceChecked;
    const upcoming = events.filter((e) => e.endDate >= new Date()).length;
    $("#calSum").textContent = `${upcoming} upcoming windows · next ${fmt(n.sd)}`;
    $("#mwHalfTitle").textContent = mwHalf.replace(" ", "");
  }
  function renderMwCal() {
    const [y, h] = halfParts(mwHalf);
    renderHalfYear($("#mwCal"), y, h, {
      colLabel: "Window",
      blocks: events.filter((e) => mwFilter === "all" || e.category === mwFilter).map((e) => ({ id: e.id, start: e.sd, end: e.ed, kind: e.category, label: shortLabel(e), title: e.week + " · " + e.title + " · " + e.displayTime })),
      selectedId: mwSel,
      emptyText: "SAP has not published windows for this half year in the sources the daily check watches. They appear here as soon as the SAP schedule document lists them.",
      onPick: (id) => { mwSel = id; mwDay = null; renderMwCal(); renderMwList(); renderMwDetail(); },
      onDay: (d) => { const hit = events.find((e) => d >= e.sd && d <= e.ed); if (hit) { mwSel = hit.id; mwDay = null; } else { mwDay = d; } renderMwCal(); renderMwList(); renderMwDetail(); }
    });
  }
  function renderMwList() {
    const el = $("#mwList");
    const n = nextEvent();
    el.innerHTML = events.filter((e) => mwFilter === "all" || e.category === mwFilter).map((e) => `
      <button type="button" class="row ${e.category}${e.endDate < new Date() ? " past" : ""}" data-id="${esc(e.id)}" aria-pressed="${e.id === mwSel}">
        <span class="wk"><strong>${esc(e.week)}</strong><small>${fmt(e.sd)}</small></span>
        <span><span class="t">${esc(e.title)}</span><span class="d">${esc(e.displayTime)}</span></span>
        <span class="m">${e.id === n.id ? '<span class="badge next">Next</span>' : ""}${e.hotfixCollection ? `<span class="badge hfc">${esc(e.hotfixCollection.code)}</span>` : ""}<span class="badge">${esc(catLabel[e.category])}</span></span>
      </button>`).join("");
    $$(".row", el).forEach((b) => b.addEventListener("click", () => { mwSel = b.dataset.id; mwHalf = halfOf(events.find((e) => e.id === mwSel).sd); segPicker($("#halfPick"), halves, mwHalf, onHalf); renderMwCal(); renderMwList(); renderMwDetail(); }));
  }
  function signalCards(list, type) {
    if (!list || !list.length) return "";
    return list.map((s) => `<section class="card"><h4><span class="badge${/required/i.test(s.status || "") ? " warn" : ""}">${esc(type)}</span>${s.status ? `<span class="hint">${esc(s.status)}</span>` : ""}</h4><b>${esc(s.label)}</b><p>${esc(s.summary)}</p>${s.items && s.items.length ? `<ul>${s.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}${s.source ? `<div class="src">Source: ${esc(s.source)}</div>` : ""}</section>`).join("");
  }
  function renderMwDetail() {
    if (mwDay) { renderChanges(null, mwDay); const nx = events.find((x) => x.sd >= mwDay); $("#mwDetail").innerHTML = `<h3>${fmtL(mwDay)}</h3><p>No SAP window on this day. ${nx ? `The next one is <b>${esc(nx.title)}</b> on ${fmtL(nx.sd)}, ${esc(nx.displayTime)}.` : "No later window is listed in the tracked sources."}</p>`; return; }
    const e = events.find((x) => x.id === mwSel) || nextEvent();
    const hf = e.hotfixCollection;
    const hfHtml = hf ? `<section class="card"><h4>${esc(hf.code)}: ${hf.correctionCount} application corrections</h4><p>Released ${esc(hf.releasedOn)} for release ${esc(hf.release)}, <a href="${esc(hf.noteUrl)}" target="_blank" rel="noreferrer">SAP Note ${esc(hf.sapNote)}</a>. The full list is under the calendar.</p></section>` : "";
    renderChanges(e);
    const lvlList = wnByEvent[e.id] || [];
    const wnLine = WN ? (lvlList.length ? `<section class="card"><h4>SAP What's New: ${lvlList.length} functional changes</h4><p>Level ${esc(Array.from(new Set(lvlList.map((x) => x.level))).join(", "))}, valid from ${esc(Array.from(new Set(lvlList.map((x) => x.valid))).sort()[0])}. Listed under the calendar with SAP's description and link for each.</p></section>` : "") : "";
    const dw = e.detailWatch ? `<section class="card"><h4><span class="badge ${/confirmed|published/i.test(e.detailWatch.status) ? "ok" : "warn"}">${esc(e.detailWatch.status)}</span>${esc(e.detailWatch.label)}</h4><p>${esc(e.detailWatch.summary)}</p><ul>${e.detailWatch.expectedFrom ? `<li>Expected from: ${esc(e.detailWatch.expectedFrom)}</li>` : ""}<li>Source being checked: ${esc(e.detailWatch.expectedSource)}</li><li>Daily action: ${esc(e.detailWatch.nextAction)}</li></ul></section>` : "";
    $("#mwDetail").innerHTML = `<p class="kind ${e.category}">${esc(catLabel[e.category])} · ${esc(e.week)}</p><h3>${esc(e.title)}</h3>
      <dl class="dates"><div><dt>Window</dt><dd>${esc(e.displayTime)}</dd></div><div><dt>Systems</dt><dd>${esc(e.systems)}</dd></div></dl>
      <p>${esc(e.description)}</p>${wnLine}${hfHtml}${dw}
      <div class="foot"><span>Source: ${esc(data.sourceLabel)}</span><span>${esc(data.timezone)}</span></div>`;
  }
  function onHalf(v) { mwHalf = v; renderMwCal(); $("#mwHalfTitle").textContent = mwHalf.replace(" ", ""); }
  segPicker($("#halfPick"), halves, mwHalf, onHalf);
  $$("#viewPick button").forEach((b) => b.addEventListener("click", () => { mwView = b.dataset.view; $$("#viewPick button").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#mwCal").hidden = mwView !== "cal"; $("#mwList").hidden = mwView !== "list"; }));



  // ---------- SAP What's New entries (whatsnew.json, pulled daily from the SAP What's New Viewer) ----------
  let WN = null; const wnByEvent = {}; let wnLevelAt = () => null;
  fetch("whatsnew.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!j) return; WN = j; mapWhatsNew(); renderMwDetail(); }).catch(() => {});
  function mapWhatsNew() {
    const byVersion = {}; WN.entries.forEach((x) => (byVersion[x.version] = byVersion[x.version] || []).push(x));
    const levels = WN.versions.filter((v) => v.validAsOf).map((v) => ({ ...v, d: pd(v.validAsOf), base: !/\(HFC/.test(v.version) })).sort((a, b) => a.d - b.d);
    const deployWindows = events.filter((e) => e.category === "maintenance" || e.category === "upgrade");
    levels.forEach((lv) => {
      let targets;
      if (lv.base) targets = events.filter((e) => e.category === "upgrade" && e.title.includes(lv.version.slice(0, 4)));
      else targets = [deployWindows.find((e) => e.sd >= lv.d)].filter(Boolean);
      targets.forEach((e) => { (wnByEvent[e.id] = wnByEvent[e.id] || []).push(...byVersion[lv.version].map((x) => ({ ...x, level: lv.version }))); });
    });
    wnLevelAt = (d) => { const l = levels.filter((lv) => !lv.base && lv.d <= d); return l.length ? l[l.length - 1] : null; };
  }
  const wnDocUrl = (x) => x.doc ? `${WN.source.docBase}${x.loio}/${x.doc}.html?version=${encodeURIComponent(x.dv)}&locale=en-US` : WN.source.viewerUrl;
  function wnRelevance(x) {
    if (!scope) return null;
    const ids = (x.scope || "").split(/\s+/).filter(Boolean);
    const mine = new Set(scope.items.map((i) => i.id));
    const hitIds = ids.filter((i) => mine.has(i));
    const locCountries = Object.entries(S.countries).filter(([, n]) => new RegExp("\\b" + n + "\\b", "i").test(x.loc || "")).map(([c]) => c);
    if (locCountries.length && !locCountries.some((c) => scope.countries.includes(c))) return { status: "out", label: "Not in your scope", why: "Localised for " + locCountries.map((c) => S.countries[c]).join(", ") + ", not one of your countries" };
    if (hitIds.length) return { status: "hit", label: "Affects your scope", why: "Scope item " + hitIds.join(", ") + " is active for you" };
    if (ids.length) return { status: "out", label: "Not in your scope", why: "Needs scope item " + ids.slice(0, 4).join(", ") + (ids.length > 4 ? "…" : "") + ", not active for you" };
    return { status: "cross", label: "Applies to every tenant", why: locCountries.length ? "Localised for " + locCountries.map((c) => S.countries[c]).join(", ") + "; no scope item condition" : "No scope item condition; review" };
  }

  // ---------- hotfix correction lists dropped from the SAP Note PDF (S-user only, stays in this browser) ----------
  function hfcStore(id, val) { try { if (val === undefined) { const v = localStorage.getItem("mw-hfc-" + id); return v ? JSON.parse(v) : null; } if (val) localStorage.setItem("mw-hfc-" + id, JSON.stringify(val)); else localStorage.removeItem("mw-hfc-" + id); } catch (e) { return null; } }
  function parseHfcText(text) {
    const rows = []; const seen = new Set();
    const re = /\b([A-Z]{2}(?:-[A-Z0-9]{1,10}){0,7})\s{1,4}([A-Z0-9(\[][^\n]{12,220}?)(?=\s{2,}[A-Z]{2}-[A-Z0-9-]+\s|\n|$)/g;
    let m; const t = String(text || "").replace(/\r/g, "");
    while ((m = re.exec(t))) { const comp = m[1], sum = m[2].trim(); if (!/^(SAP|PDF|HFC|ID|NO|AND|THE|FOR)$/.test(comp) && comp.includes("-") && !seen.has(comp + sum)) { seen.add(comp + sum); rows.push({ component: comp, summary: sum }); } }
    const code = (t.match(/HFC\s?0?(\d{1,2})/i) || [])[1];
    return { code: code ? "HFC" + code.padStart(2, "0") : "", corrections: rows };
  }
  async function readHfcFile(file, e) {
    let text = "";
    if (file.name.toLowerCase().endsWith(".pdf")) {
      const pdfjs = await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.min.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.worker.min.mjs";
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p); const tc = await pg.getTextContent(); let lastY = null; tc.items.forEach((it) => { const y = Math.round(it.transform[5]); text += (lastY !== null && Math.abs(y - lastY) > 2 ? "\n" : " ") + it.str; lastY = y; }); text += "\n"; }
    } else text = await file.text();
    const parsed = parseHfcText(text);
    if (!parsed.corrections.length) { alert("No correction lines found. The SAP Note attachment lists one correction per line as component and short description."); return; }
    hfcStore(e.id, { code: parsed.code, file: file.name, corrections: parsed.corrections, addedOn: iso(today) });
    renderChanges(e);
  }

  // ---------- changes delivered in the selected window ----------
  let onlyMine = false;
  function changeItems(e) {
    const items = [];
    const hfcs = [];
    if (e.hotfixCollection) hfcs.push({ code: e.hotfixCollection.code, note: "SAP Note " + e.hotfixCollection.sapNote, corrections: e.hotfixCollection.corrections });
    const dropped = hfcStore(e.id); if (dropped) hfcs.push({ code: dropped.code || "Hotfix collection", note: dropped.file, corrections: dropped.corrections });
    hfcs.forEach((h) => h.corrections.forEach((c) => { const k = S.classify(c.component); items.push({ kind: "fix", type: "Hotfix correction", ref: c.component, area: k.country ? "Localisation · " + S.countries[k.country] : k.area, text: c.summary, m: mark(c.component), src: h.code + ", " + h.note, url: e.hotfixCollection ? e.hotfixCollection.noteUrl : "https://me.sap.com/notes" }); }));
    (wnByEvent[e.id] || []).forEach((x) => items.push({ kind: "wn", type: (x.type === "Changed" ? "Changed function" : x.type === "Deleted" ? "Removed function" : "New function") + (/action/i.test(x.action) ? ", action required" : ""), ref: x.title, area: x.lob + (x.area ? " · " + x.area : ""), text: x.desc, m: wnRelevance(x), src: "What's New " + x.level + (x.scope ? ", scope " + x.scope : "") + (x.loc && x.loc !== "No localization" ? ", " + x.loc : ""), url: wnDocUrl(x), id: x.id, action: x.action, cat: x.cat, tech: x.tech }));
    (e.productUpdates || []).forEach((p) => { items.push({ kind: "pu", type: "Product update", ref: p.label, area: "Cross-application", text: p.summary, m: scope ? { status: "cross", label: "Review", why: "Product update; not tied to a scope item" } : null, src: p.source || "" }); });
    (e.customerActions || []).forEach((p) => { items.push({ kind: "ca", type: "Customer action", ref: p.label, area: "Cross-application", text: p.summary, m: scope ? { status: "cross", label: p.status || "Action", why: "Customer action; applies to every tenant" } : null, src: p.source || "" }); });
    return items;
  }
  function renderChanges(e, day) {
    const title = $("#chgTitle"), body = $("#chgBody"), filt = $("#chgFilter");
    if (!e) { title.textContent = day ? "Changes on " + fmtL(day) : ""; filt.innerHTML = ""; body.innerHTML = day ? '<p class="note">No SAP window on this day, so nothing was delivered.</p>' : ""; return; }
    title.innerHTML = `Changes delivered in ${esc(e.title)} <span class="hint">${esc(e.week)} · ${esc(e.displayTime)}</span>`;
    const items = changeItems(e);
    const hits = items.filter((i) => i.m && i.m.status === "hit").length;
    filt.innerHTML = scope ? `<span class="seg small"><button type="button" data-f="all" aria-pressed="${!onlyMine}">All changes (${items.length})</button><button type="button" data-f="mine" aria-pressed="${onlyMine}">Relevant to my scope (${items.filter((i) => i.m && i.m.status !== "out").length})</button></span><span class="hint">Scope: ${scope.items.length} items${scope.label === "sample" ? " (sample)" : ""}, ${scope.countries.map((c) => S.countries[c]).join(", ") || "no countries"}. ${hits} directly affected.</span>` : "";
    $$("#chgFilter button").forEach((b) => b.addEventListener("click", () => { onlyMine = b.dataset.f === "mine"; renderChanges(e); }));
    const lvl = WN ? wnLevelAt(e.sd) : null;
    const hfcZone = `<div class="hfc-drop"><b>Hotfix corrections (bug fixes) for this window:</b> ${hfcStore(e.id) ? `${hfcStore(e.id).corrections.length} loaded from ${esc(hfcStore(e.id).file)} <button type="button" class="lnk" id="hfcClear">remove</button>` : e.hotfixCollection ? `${e.hotfixCollection.correctionCount} from SAP Note ${esc(e.hotfixCollection.sapNote)}.` : `SAP publishes the correction list only behind an S-user login, as a PDF attached to the patch collection information note in <a href="https://me.sap.com/notes" target="_blank" rel="noreferrer">SAP for Me</a>. Download it and drop it here to list the fixes: <input type="file" id="hfcFile" accept=".pdf,.txt,.csv">`}</div>`;
    if (!items.length) {
      body.innerHTML = `${hfcZone}<p class="note">${WN ? `SAP's What's New Viewer lists functional changes by hotfix collection level and ties each level to the maintenance window that deploys it. No level is tied to this window${lvl ? `; the level in force on this date is <b>${esc(lvl.version)}</b>, valid from ${fmt(lvl.d)} (${lvl.count} entries, shown on that window).` : "."}` : "Loading SAP's What's New entries…"}</p>`;
      wireHfc(e); return;
    }
    const order = { hit: 0, cross: 1, out: 2 };
    const impact = e.category === "change" ? "Online software change: no downtime, applied while the system is in use." : e.category === "upgrade" ? "Release upgrade: the tenant is unavailable during the window." : e.category === "maintenance" ? "Maintenance window: the tenant is unavailable during the window while SAP applies the corrections." : "Technical preparation: no business downtime.";
    const links = [];
    if (e.hotfixCollection) links.push([`SAP Note ${e.hotfixCollection.sapNote}, full ${e.hotfixCollection.code} correction list`, e.hotfixCollection.noteUrl]);
    links.push(["What's New Viewer", "https://help.sap.com/whats-new/cf0cb2cb149741b4b553526a73d02f11"], ["Release Assessment and Scope Dependency (RASD)", "https://pages.community.sap.com/topics/s4hana-cloud/release-assessment"], ["SAP for Me, system announcements", "https://me.sap.com/"]);
    const groups = {};
    items.forEach((i) => { const g = groups[i.area] || (groups[i.area] = { area: i.area, n: 0, ex: [], st: "none", types: new Set() }); g.n++; if (/action required/i.test(i.type)) g.act = (g.act || 0) + 1; if (i.kind === "fix") g.fix = (g.fix || 0) + 1; if (g.ex.length < 3) g.ex.push({ t: i.kind === "fix" ? i.text : i.ref, url: i.kind === "wn" ? i.url : null }); if (i.m && (g.st === "none" || order[i.m.status] < order[g.st])) g.st = i.m.status; });
    let rows = Object.values(groups).sort((a, b) => (scope ? (order[a.st] ?? 3) - (order[b.st] ?? 3) : 0) || b.n - a.n);
    if (scope && onlyMine) rows = rows.filter((g) => g.st !== "out");
    const relLabel = { hit: "Affects your scope", cross: "Cross-application, review", out: "Not in your scope" };
    const trim = (x) => x.length > 120 ? x.slice(0, 117) + "…" : x;
    const all = items.slice().sort((a, b) => (scope ? order[a.m.status] - order[b.m.status] : 0) || a.area.localeCompare(b.area)).filter((i) => !(scope && onlyMine && i.m && i.m.status === "out"));
    body.innerHTML = `${hfcZone}<p class="impact"><b>Impact:</b> ${esc(impact)} Systems: ${esc(e.systems)}. ${items.filter((i) => i.kind === "wn").length} functional changes from SAP's What's New, ${items.filter((i) => i.kind === "fix").length} hotfix corrections, ${items.filter((i) => i.kind === "pu" || i.kind === "ca").length} announcements, in ${Object.keys(groups).length} areas${scope ? `; ${hits} directly affect your scope` : ""}.</p>
      <table class="areas"><thead><tr><th style="width:260px">Area</th><th class="num" style="width:90px">Changes</th><th>What changed (examples)</th><th style="width:230px">${scope ? "Relevance" : ""}</th></tr></thead><tbody>${rows.map((g) => `<tr class="${g.st === "hit" ? "hl" : g.st === "out" ? "dim" : ""}"><td><b>${esc(g.area)}</b><div class="hint">${[g.fix ? g.fix + " fixes" : "", g.n - (g.fix || 0) ? (g.n - (g.fix || 0)) + " functional" : "", g.act ? g.act + " need action" : ""].filter(Boolean).join(" · ")}</div></td><td class="num">${g.n}</td><td>${g.ex.map((x) => `<div>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noreferrer">${esc(trim(x.t))}</a>` : esc(trim(x.t))}</div>`).join("")}</td><td>${scope ? esc(relLabel[g.st] || "") : ""}</td></tr>`).join("")}</tbody></table>
      <p class="srcline"><b>More detail at the source:</b> ${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(l)}</a>`).join(" · ")}</p>
      <details class="sub"><summary>All ${all.length} items in this window, with SAP's own description and link</summary><table><thead><tr><th style="width:150px">Type</th><th style="width:220px">Component / source</th><th style="width:220px">Area</th><th>Change</th><th style="width:220px">${scope ? "Relevance" : ""}</th></tr></thead><tbody>${all.map((i) => `<tr class="${i.m && i.m.status === "hit" ? "hl" : i.m && i.m.status === "out" ? "dim" : ""}"><td>${esc(i.type)}</td><td class="${i.kind === "fix" ? "mono" : ""}">${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noreferrer">${esc(i.ref)}</a>` : esc(i.ref)}<div class="hint">${esc(i.src)}</div></td><td>${esc(i.area)}</td><td>${esc(i.text)}</td><td>${i.m ? `<b>${esc(i.m.label)}</b><div class="hint">${esc(i.m.why)}</div>` : ""}</td></tr>`).join("")}</tbody></table></details>`;
    wireHfc(e);
  }
  function wireHfc(e) { const f = $("#hfcFile"); if (f) f.addEventListener("change", (ev) => { if (ev.target.files[0]) readHfcFile(ev.target.files[0], e); }); const c = $("#hfcClear"); if (c) c.addEventListener("click", () => { hfcStore(e.id, null); renderChanges(e); }); }
  $$("[data-panel]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.panel === "cbc" ? "#chgPanelCbc" : "#chgPanelUpload"; const other = b.dataset.panel === "cbc" ? "#chgPanelUpload" : "#chgPanelCbc"; const p = $(id); p.hidden = !p.hidden; $(other).hidden = true; $$("[data-panel]").forEach((x) => x.classList.toggle("on", x === b && !p.hidden)); }));
  const cbcPrompt = "In this SAP Central Business Configuration tenant, open the Scoping area and then View Solution Scope for the Production tenant (the deployed, activated scope). List every activated scope item in full, no summarising, as CSV with the header Scope Item,Name,Line of Business,Country. One row per scope item and country combination. Include every country in scope. If the list is paged or filtered, go through all pages and clear the filters first. Return only the CSV.";
  $("#copyCbcPrompt").addEventListener("click", async () => { try { await navigator.clipboard.writeText(cbcPrompt); $("#copyCbcPrompt").textContent = "Copied"; setTimeout(() => { $("#copyCbcPrompt").textContent = "Copy instructions for Claude in Chrome"; }, 1500); } catch (err) { window.prompt("Copy these instructions", cbcPrompt); } });
  $("#cbcApply").addEventListener("click", () => applyScope(S.parseScope($("#cbcText").value), "CBC via Claude in Chrome"));

  // sources
  const sources = [
    ["SAP schedule PDF", "https://www.sap.com/docs/download/2021/09/58ffa59e-f97d-0010-bca6-c68f7e60039b.pdf", "Upgrade and maintenance schedule, 3-system landscape"],
    ["SAP Note 3646210", "https://me.sap.com/notes/3646210", "2602 patch collection information note (hotfix collections)"],
    ["2608 upgrade guidance", "https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/get-ready-for-the-2608-upgrade-of-the-sap-cloud-erp-public-edition/ba-p/14421165", "SAP Community"],
    ["2602.4 What's New", "https://help.sap.com/docs/SAP_S4HANA_CLOUD/ee9ee0ca4c3942068ea584d2f929b5b1/3ee2f812232c421dba6e02c3dc00d02f.html?locale=en-US&state=PRODUCTION&version=2602.12", "SAP Help Portal"],
    ["RASD 2026 updates", "https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/release-assessment-and-scope-dependency-for-sap-s-4hana-cloud-public/ba-p/14410548", "Release Assessment and Scope Dependency"],
    ["IAM app activation", "https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/why-it-s-important-to-activate-new-apps-and-how-to-do-it-short-version/ba-p/14399282", "Successor apps before 2608"],
    ["ERP product feed", "https://community.sap.com/khhcw49343/rss/board?board.id=erp-blog-sap", "SAP Community RSS, watched daily"],
    ["Extensibility Explorer", "https://help.sap.com/crawler/PRODUCTION/SAP_EXTENSIBILITY_EXPLORER/SHIP/en-US", "SAP Help crawler, watched daily"],
    ["Release assessment", "https://pages.community.sap.com/topics/s4hana-cloud/release-assessment", "SAP Community topic page"]
  ];
  $("#srcList").innerHTML = sources.map(([l, u, n]) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(l)}<small>${esc(n)}</small></a>`).join("");
  $("#srcSum").textContent = `${sources.length} SAP sources · checked ${data.sourceChecked}`;
  fetch("status.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((st) => {
    if (!st) return;
    const when = st.checkedAtSydney || st.checkedAt.slice(0, 10);
    $("#sourceChecked").textContent = when.replace("T", " ");
    const ok = (st.sources || []).filter((x) => /^reachable/.test(x.status || "")).length;
    $("#srcSum").textContent = `Daily check ran ${when.replace("T", " ")} Sydney · ${ok} of ${(st.sources || []).length} sources answered${st.whatsnew ? ` · What's New ${st.whatsnew.entries} entries, latest level ${esc((st.whatsnew.levels || [])[0]?.version || "")}` : ""}`;
    const rows = (st.sources || []).map((x) => `<tr class="${/^reachable/.test(x.status || "") ? "" : "dim"}"><td>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noreferrer">${esc(x.title)}</a>` : esc(x.title)}</td><td>${esc(x.status || "")}${x.httpStatus ? " (" + x.httpStatus + ")" : ""}</td><td>${x.lastChangedAt ? esc(String(x.lastChangedAt).slice(0, 10)) : "-"}</td></tr>`).join("");
    const box = document.createElement("div"); box.style.marginTop = "14px";
    box.innerHTML = `<h3 style="font-weight:400;margin-bottom:6px">Last run ${esc(when.replace("T", " "))} Sydney${st.runUrl ? ` · <a href="${esc(st.runUrl)}" target="_blank" rel="noreferrer">workflow run</a>` : ""}</h3><table><thead><tr><th>Source watched</th><th style="width:260px">Answered</th><th style="width:160px">Last change seen</th></tr></thead><tbody>${rows || '<tr><td colspan="3">No source check recorded yet.</td></tr>'}</tbody></table>`;
    $("#srcList").insertAdjacentElement("afterend", box);
  }).catch(() => {});

  // scope loading
  function renderScope() {
    const tb = $("#scopeTable tbody");
    if (!scope || !scope.items.length) { $("#scopeSum").textContent = "No scope loaded"; $("#scopeMeta").textContent = ""; tb.innerHTML = ""; $("#scopeStatus").className = "status"; $("#scopeStatus").textContent = 'Nothing loaded yet. Until then the hotfix table and the window details show every correction without a "your scope" mark.'; return; }
    const hf = events.find((e) => e.hotfixCollection);
    const perArea = {}; if (hf) hf.hotfixCollection.corrections.forEach((c) => { const k = S.classify(c.component); const a = k.country ? "Localisation · " + S.countries[k.country] : k.area; perArea[a] = (perArea[a] || 0) + 1; });
    const cs = scope.countries.map((c) => S.countries[c]).join(", ") || "none given";
    $("#scopeMeta").textContent = scope.label === "sample" ? "sample data" : scope.label || "";
    const hits = hf ? hf.hotfixCollection.corrections.filter((c) => S.impact(c.component, scope).status === "hit").length : 0;
    $("#scopeStatus").className = "status ok";
    $("#scopeStatus").innerHTML = `<b>${scope.items.length} scope items</b> across ${new Set(scope.items.map((i) => i.area)).size} lines of business, countries ${esc(cs)}${scope.label ? ", from " + esc(scope.label) : ""}. <span class="you">${hits} of ${hf ? hf.hotfixCollection.correctionCount : 0} ${hf ? hf.hotfixCollection.code : ""} corrections directly affect you.</span> Use "Relevant to my scope" above the list to filter. Stored in this browser only.`;
    tb.innerHTML = scope.items.map((i) => `<tr><td class="mono">${esc(i.id)}</td><td>${esc(i.name)}</td><td>${esc(i.area)}</td></tr>`).join("");
  }
  function applyScope(parsed, label) {
    if (!parsed.items.length) { $("#chgPanelUpload").hidden = false; $("#scopeStatus").className = "status bad"; $("#scopeStatus").textContent = "No scope item IDs found. IDs look like J58, BD9 or 1SG. Check the export has a Scope Item column, or paste the IDs."; return; }
    scope = { items: parsed.items, countries: parsed.countries, label: label || "" }; saveScope(); refreshAll();
  }
  async function readFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".pdf")) {
      $("#scopeStatus").className = "status"; $("#scopeStatus").textContent = "Reading the PDF in your browser…";
      try {
        const pdfjs = await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.min.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.8.69/pdf.worker.min.mjs";
        const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        let text = "";
        for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p); const tc = await pg.getTextContent(); let lastY = null; tc.items.forEach((it) => { const y = Math.round(it.transform[5]); text += (lastY !== null && Math.abs(y - lastY) > 2 ? "\n" : " ") + it.str; lastY = y; }); text += "\n"; }
        applyScope(S.parseScope(text, { pdf: true }), file.name);
      } catch (err) { $("#scopeStatus").className = "status bad"; $("#scopeStatus").textContent = "The PDF could not be read here (" + (err && err.message ? err.message : err) + "). Export the scope as CSV instead, or paste the IDs."; }
    } else { applyScope(S.parseScope(await file.text()), file.name); }
  }
  $("#scopeFile").addEventListener("change", (ev) => { if (ev.target.files[0]) readFile(ev.target.files[0]); });
  const drop = $("#drop");
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (ev) => { ev.preventDefault(); drop.style.borderColor = "var(--blue)"; }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (ev) => { ev.preventDefault(); drop.style.borderColor = ""; }));
  drop.addEventListener("drop", (ev) => { const f = ev.dataTransfer.files && ev.dataTransfer.files[0]; if (f) readFile(f); });
  $("#scopeApply").addEventListener("click", () => applyScope(S.parseScope($("#scopeText").value), "pasted list"));
  $("#scopeSample").addEventListener("click", () => { scope = { ...S.sample }; saveScope(); refreshAll(); });
  $("#scopeClear").addEventListener("click", () => { scope = null; saveScope(); $("#scopeText").value = ""; refreshAll(); });

  function refreshAll() { renderWatchFacts(); renderMwCal(); renderMwList(); renderMwDetail(); renderScope(); }
  refreshAll();

  // ---------- system refresh ----------
  const blocks = tdr.blocks.map((b, i) => ({ ...b, id: "tdr-" + i, start: pd(b.start), end: pd(b.end) }));
  const slots = blocks.filter((b) => b.kind === "tdr").map((b) => { const requestBy = add(b.start, -7), confirmBy = prevWed(b.start), readyBy = add(b.start, -1); let status, cls; if (today > b.end) { status = "Past"; cls = "no"; } else if (today >= b.start) { status = "Running now"; cls = "ok"; } else if (today > confirmBy) { status = "Confirmation deadline passed"; cls = "no"; } else if (today > requestBy) { status = "Request deadline passed, confirm by " + fmt(confirmBy); cls = "warn"; } else { status = "Open · request by " + fmt(requestBy); cls = "ok"; } return { ...b, requestBy, confirmBy, readyBy, transferEnd: add(b.start, 1), verifyEnd: add(b.start, 3), status, cls, open: today <= requestBy, label: fmt(b.start, { day: "numeric", month: "short" }) + " to " + fmt(b.end, { day: "numeric", month: "short", year: "numeric" }) }; });
  const periods = blocks.filter((b) => b.kind !== "tdr").map((b) => ({ ...b, label: b.label || "Maintenance Period" }));
  const nextSlot = slots.find((s) => today <= s.end) || slots[slots.length - 1];
  const nextOpen = slots.find((s) => s.open) || nextSlot;
  let tdrDay = null, tdrSel = nextSlot.id, tdrHalf = halfOf(nextSlot.start), planSlot = nextOpen.id, planTarget = "Test", planDep = "Depersonalised";
  const tdrHalves = Array.from(new Set(blocks.map((b) => halfOf(b.start)))).sort();

  $("#tdrLine").innerHTML = `${today >= nextSlot.start && today <= nextSlot.end ? "Running now" : "Next slot"}: <b>${esc(nextSlot.label)}</b>. Next slot you can still request: <b>${esc(nextOpen.label)}</b>, request by ${fmt(nextOpen.requestBy)}, confirm by ${fmt(nextOpen.confirmBy)}.`;
  $("#tdrHalfTitle").textContent = tdrHalf.replace(" ", "");
  $("#tdrCalSum").textContent = `${slots.filter((s) => today <= s.end).length} slots to come · next ${nextSlot.label}`;

  function renderTdrCal() {
    const [y, h] = halfParts(tdrHalf);
    renderHalfYear($("#tdrCal"), y, h, { colLabel: "TDR", periods, blocks: slots.map((s) => ({ id: s.id, start: s.start, end: s.end, kind: "tdr", label: "TDR", title: "Test Data Refresh slot " + s.label + " · " + s.status })), selectedId: tdrSel, onPick: (id) => { tdrSel = id; tdrDay = null; renderTdrCal(); renderTdrDetail(); }, onDay: (d) => { const hit = slots.find((x) => d >= x.start && d <= x.end); if (hit) { tdrSel = hit.id; tdrDay = null; } else { tdrDay = d; } renderTdrCal(); renderTdrDetail(); } });
  }
  function dateRow(dt, d, note) { const passed = d < today; return `<div><dt>${esc(dt)}</dt><dd class="${passed ? "passed" : ""}">${fmt(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}${note ? ` <span class="hint">${esc(note)}</span>` : ""}${passed ? " (passed)" : ""}</dd></div>`; }
  function renderTdrDetail() {
    if (tdrDay) { const p = periods.find((x) => tdrDay >= x.start && tdrDay <= x.end); const nx = slots.find((x) => x.start >= tdrDay); $("#tdrDetail").innerHTML = `<h3>${fmtL(tdrDay)}</h3><p>${p ? `No Test Data Refresh can run during the ${esc(p.label)}, ${fmt(p.start)} to ${fmt(p.end)}.` : "SAP offers no refresh slot on this day."} ${nx ? `The next slot is <b>${esc(nx.label)}</b>, ${esc(nx.status.toLowerCase())}.` : ""}</p>`; return; }
    const s = slots.find((x) => x.id === tdrSel) || nextSlot;
    $("#tdrDetail").innerHTML = `<p class="kind tdr">Test Data Refresh slot · ${esc(s.status)}</p><h3>${esc(s.label)}</h3>
      <p>Four-day slot, ${fmtL(s.start)} to ${fmtL(s.end)}. Calendar week ${isoWeek(s.start)}.${s.note ? " " + esc(s.note) + "." : ""}</p>
      <dl class="dates">${dateRow("Request in SAP for Me by", s.requestBy, "7 days before")}${dateRow("Final confirmation by", s.confirmBy, "the Wednesday before")}${dateRow("Readiness check green by", s.readyBy, "24 hours before")}${dateRow("Test tenant unavailable from", s.start, "about 24 hours")}${dateRow("Your verification until", s.verifyEnd, "48 hours, then confirm")}</dl>
      <div class="acts">${s.open ? `<button type="button" class="btn primary" id="planThis">Plan this slot</button>` : `<span class="hint">This slot can no longer be requested. The planner uses the next open slot.</span>`}<a class="btn" href="https://me.sap.com/" target="_blank" rel="noreferrer">Open SAP for Me</a></div>`;
    const b = $("#planThis"); if (b) b.addEventListener("click", () => { planSlot = s.id; renderPlan(); $("#secPlan").open = true; $("#secPlan").scrollIntoView({ behavior: "smooth", block: "start" }); });
  }
  segPicker($("#tdrHalfPick"), tdrHalves, tdrHalf, (v) => { tdrHalf = v; renderTdrCal(); $("#tdrHalfTitle").textContent = tdrHalf.replace(" ", ""); });
  renderTdrCal(); renderTdrDetail();

  // planner
  const checks = ["Number range objects and intervals are in sync between Test and Production", "Test tenant has at least as many employees as Production", "Test and Production are on the same software release and content version", "Handle Your Extensions app is configured and current in Test", "No open transports in Test that are not yet imported to Production", "Check Your System Readiness app runs green in Test", "Test users told the tenant is unavailable from the slot start; integration partners told", "Test data that must survive the refresh is exported"];
  let checked = new Set();
  function renderPlan() {
    const openSlots = slots.filter((s) => today <= s.end);
    $("#planSlots").innerHTML = openSlots.map((s) => `<button type="button" class="opt${s.open ? "" : " off"}" data-v="${esc(s.id)}" aria-pressed="${s.id === planSlot}" ${s.open ? "" : "disabled"}>${esc(s.label)}<small>${esc(s.status)}</small></button>`).join("");
    $$("#planSlots .opt").forEach((b) => b.addEventListener("click", () => { planSlot = b.dataset.v; renderPlan(); }));
    $("#planChecks").innerHTML = checks.map((c, i) => `<label><input type="checkbox" data-i="${i}" ${checked.has(i) ? "checked" : ""}><span>${esc(c)}</span></label>`).join("");
    $$("#planChecks input").forEach((cb) => cb.addEventListener("change", () => { const i = Number(cb.dataset.i); cb.checked ? checked.add(i) : checked.delete(i); renderPlanOut(); }));
    $$("#planTarget .opt").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.v === planTarget); b.onclick = () => { planTarget = b.dataset.v; renderPlan(); }; });
    $$("#planDep .opt").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.v === planDep); b.onclick = () => { planDep = b.dataset.v; renderPlan(); }; });
    renderPlanOut();
  }
  function planText(s) { return `Test Data Refresh request plan\nSlot: ${fmtL(s.start)} to ${fmtL(s.end)} (CW ${isoWeek(s.start)})\nSource: Production tenant\nTarget: ${planTarget} tenant\nPersonal data: ${planDep}\n\nRequest in SAP for Me by: ${fmtL(s.requestBy)}\nFinal confirmation by: ${fmtL(s.confirmBy)}\nReadiness check green by: ${fmtL(s.readyBy)}\nTarget unavailable: from ${fmtL(s.start)}, about 24 hours\nVerification and result confirmation: until ${fmtL(s.verifyEnd)}\n\nPrerequisites done: ${checked.size} of ${checks.length}\n${checks.map((c, i) => (checked.has(i) ? "[x] " : "[ ] ") + c).join("\n")}\n\nSAP references: SAP for Me service request (Test Data Refresh), Check Your System Readiness app, Handle Your Extensions app, SAP Note 3070606, incident component CA-DT-TDR.`; }
  function renderPlanOut() {
    const s = slots.find((x) => x.id === planSlot) || nextOpen;
    const ready = checked.size === checks.length;
    $("#planSum").textContent = `${s.label} · ${planTarget} · ${checked.size} of ${checks.length} prerequisites ticked`;
    $("#planOut").innerHTML = `<h3>Your request summary</h3>
      <div class="status ${ready ? "ok" : "warn"}">${ready ? "All prerequisites ticked. Raise the request in SAP for Me." : (checks.length - checked.size) + " prerequisites still open. SAP cancels the service if the readiness check is not green 24 hours before the slot."}</div>
      <dl><div><dt>Slot</dt><dd>${esc(s.label)}</dd></div><div><dt>Source to target</dt><dd>Production to ${esc(planTarget)} tenant, ${esc(planDep.toLowerCase())}</dd></div><div><dt>Request by</dt><dd>${fmtL(s.requestBy)}</dd></div><div><dt>Confirm by</dt><dd>${fmtL(s.confirmBy)}</dd></div><div><dt>Readiness green by</dt><dd>${fmtL(s.readyBy)}</dd></div><div><dt>Test unavailable</dt><dd>${fmtL(s.start)}, about 24 hours</dd></div><div><dt>Verify and confirm by</dt><dd>${fmtL(s.verifyEnd)}</dd></div></dl>
      <div class="acts"><a class="btn primary" href="https://me.sap.com/" target="_blank" rel="noreferrer">Open SAP for Me</a><button type="button" class="btn" id="copyPlan">Copy summary</button><button type="button" class="btn" id="icsPlan">Reminders (.ics)</button></div>
      <p class="hint" style="margin-top:10px">The request itself is raised by your S-user in SAP for Me. This page prepares the dates and the checklist; it does not send anything to SAP.</p>`;
    $("#copyPlan").addEventListener("click", async () => { try { await navigator.clipboard.writeText(planText(s)); $("#copyPlan").textContent = "Copied"; setTimeout(() => { $("#copyPlan").textContent = "Copy summary"; }, 1500); } catch (e) { window.prompt("Copy the summary", planText(s)); } });
    $("#icsPlan").addEventListener("click", () => {
      const ev = (uid, d1, d2, sum, desc) => `BEGIN:VEVENT\r\nUID:${uid}@sap-maintenance-watch\r\nDTSTAMP:${icsd(today)}T000000Z\r\nDTSTART;VALUE=DATE:${icsd(d1)}\r\nDTEND;VALUE=DATE:${icsd(add(d2, 1))}\r\nSUMMARY:${sum}\r\nDESCRIPTION:${desc}\r\nTRANSP:TRANSPARENT\r\nBEGIN:VALARM\r\nTRIGGER:-PT12H\r\nACTION:DISPLAY\r\nDESCRIPTION:${sum}\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
      const k = iso(s.start);
      const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SAP S/4HANA Cloud Maintenance Watch//Test Data Refresh//EN\r\nCALSCALE:GREGORIAN\r\n` + ev("tdr-req-" + k, s.requestBy, s.requestBy, "Request Test Data Refresh in SAP for Me (slot " + s.label + ")", "Last day to raise the service request, 7 days before the slot.") + ev("tdr-conf-" + k, s.confirmBy, s.confirmBy, "Confirm Test Data Refresh date (slot " + s.label + ")", "Final confirmation to SAP, the Wednesday before the slot.") + ev("tdr-ready-" + k, s.readyBy, s.readyBy, "Readiness check must be green for Test Data Refresh", "Run Check Your System Readiness; unresolved issues cancel the service.") + ev("tdr-slot-" + k, s.start, s.end, "Test Data Refresh: " + planTarget + " tenant unavailable, then verify", "Data transfer about 24 hours from the slot start, verification 48 hours, then confirm the result in SAP for Me.") + "END:VCALENDAR\r\n";
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "Test-Data-Refresh-" + k + ".ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  }
  renderPlan();

  const tdrSources = [
    ["Test Data Refresh, Schedule for Customers", tdr.source.pageUrl, "SAP document page, version " + tdr.source.documentVersion],
    ["Schedule PDF", tdr.source.pdfUrl, "The calendar transcribed above, read on " + tdr.source.transcribedOn],
    ["Test Data Refresh service request on SAP for Me", "https://community.sap.com/t5/technology-blog-posts-by-sap/test-data-refresh-service-request-on-sap-for-me/ba-p/14171893", "SAP Community, the request process and the 7-day rule"],
    ["Test Data Refresh for 3-System Landscape (SAP deck, 2602)", "https://d.dam.sap.com/x/neyV6ZQ/Test_Data_Refresh_3SL_GA_2602_PUBLIC.pdf?rc=19&inline=true", "Scope, prerequisites, service process"],
    ["SAP Help Portal, Test Data Refresh", "https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/426ffb7ccc58439b805dc2c68c259904.html", "Product documentation"],
    ["SAP Community topic page", "https://pages.community.sap.com/topics/s4hana-cloud-test-data-refresh", "FAQs and updates from the TDR team"],
    ["SAP Note 3070606", "https://me.sap.com/notes/3070606", "Test Data Refresh information note (S-user)"]
  ];
  $("#tdrSrcList").innerHTML = tdrSources.map(([l, u, n]) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(l)}<small>${esc(n)}</small></a>`).join("");
  $("#tdrDisclaimer").textContent = "* " + tdr.source.disclaimer + " Transcribed from SAP\u2019s " + tdr.source.documentVersion + " document.";
})();
