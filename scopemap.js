// Scope mapping for the "your scope" marks. Everything runs in the browser; nothing is uploaded.
window.sapScopeTools = (function () {
  // Starter catalogue: scope item ID -> [name, line of business]. A CBC export with its own LoB column wins.
  const catalogue = {
    J58: ["Accounting and Financial Close", "Finance"], J59: ["Accounts Receivable", "Finance"], J60: ["Accounts Payable", "Finance"],
    J62: ["Asset Accounting", "Finance"], J54: ["Overhead Cost Accounting", "Finance"], J55: ["Margin Analysis", "Finance"],
    "1SG": ["Group Reporting - Financial Consolidation", "Group Reporting"],
    BFA: ["Basic Bank Account Management", "Treasury and Payments"], J77: ["Advanced Cash Operations", "Treasury and Payments"],
    J45: ["Procurement of Direct Materials", "Procurement"], BNX: ["Consumable Purchasing", "Procurement"], "18J": ["Requisitioning", "Procurement"], "22Z": ["Procurement of Services", "Procurement"],
    BD9: ["Sell from Stock", "Sales"], BKX: ["Credit Memo Processing", "Sales"], BKL: ["Debit Memo Processing", "Sales"],
    "3D2": ["Service Contract Management", "Service"],
    BJ5: ["Make-to-Stock Production - Discrete Manufacturing", "Manufacturing and Asset Management"], BJE: ["Quality Management in Discrete Manufacturing", "Manufacturing and Asset Management"], BH1: ["Corrective Maintenance", "Manufacturing and Asset Management"],
    BMC: ["Core Inventory Management", "Warehouse and Transport"], "1FS": ["Advanced Available-to-Promise", "Warehouse and Transport"],
    J11: ["Customer Project Management", "Professional Services"], J12: ["Project Billing", "Professional Services"]
  };
  const countries = { AU: "Australia", BR: "Brazil", US: "United States", GB: "United Kingdom", DE: "Germany", IN: "India", CN: "China", JP: "Japan", SG: "Singapore", NZ: "New Zealand", CA: "Canada", FR: "France", IT: "Italy", ES: "Spain", NL: "Netherlands", MX: "Mexico", AE: "United Arab Emirates", SA: "Saudi Arabia", ZA: "South Africa", KR: "South Korea", MY: "Malaysia", TH: "Thailand", ID: "Indonesia", PH: "Philippines", VN: "Vietnam", HK: "Hong Kong", TW: "Taiwan", CH: "Switzerland", AT: "Austria", BE: "Belgium", SE: "Sweden", NO: "Norway", DK: "Denmark", FI: "Finland", PL: "Poland", CZ: "Czech Republic", HU: "Hungary", PT: "Portugal", IE: "Ireland", TR: "Turkey", AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", EG: "Egypt", IL: "Israel", QA: "Qatar", KW: "Kuwait", RO: "Romania", GR: "Greece", LU: "Luxembourg", SK: "Slovakia", SI: "Slovenia", HR: "Croatia", BG: "Bulgaria", RS: "Serbia", KZ: "Kazakhstan", PK: "Pakistan", LK: "Sri Lanka", NG: "Nigeria", KE: "Kenya", MA: "Morocco", VE: "Venezuela", UY: "Uruguay", EC: "Ecuador", CR: "Costa Rica", PA: "Panama", GT: "Guatemala", DO: "Dominican Republic", PR: "Puerto Rico", CY: "Cyprus", MT: "Malta", EE: "Estonia", LV: "Latvia", LT: "Lithuania", IS: "Iceland", UA: "Ukraine", RU: "Russia" };

  // SAP application component -> line of business. Localisation components end in the country code.
  function classify(component) {
    const c = String(component || "").toUpperCase();
    if (/^FI-LOC/.test(c)) {
      const seg = c.split("-").slice(2);
      const cc = seg.find((x, i) => x.length === 2 && countries[x] && !(x === "FI" && i === 0));
      if (cc) return { area: "Localisation", country: cc, cross: false, why: "Country localisation for " + countries[cc] };
    }
    if (/^FI-LOC/.test(c)) return { area: "Finance", cross: false, why: "Cross-country localisation framework" };
    if (/^FIN-CS/.test(c)) return { area: "Group Reporting", cross: false, why: "Group Reporting component" };
    if (/^FIN-FSCM/.test(c)) return { area: "Treasury and Payments", cross: false, why: "Financial supply chain component" };
    if (/^(FI|CO|FIN)(-|$)/.test(c)) return { area: "Finance", cross: false, why: "Finance component" };
    if (/^(MM|LO-AB|BNS-ARI|SRM)/.test(c)) return { area: "Procurement", cross: false, why: "Procurement component" };
    if (/^(SD|LE-SHP)/.test(c)) return { area: "Sales", cross: false, why: "Sales component" };
    if (/^(LE|SCM-EWM|TM|SCM)/.test(c)) return { area: "Warehouse and Transport", cross: false, why: "Logistics component" };
    if (/^CRM-S4/.test(c)) return { area: "Service", cross: false, why: "Service component" };
    if (/^(PP|QM|PM|EAM)/.test(c)) return { area: "Manufacturing and Asset Management", cross: false, why: "Manufacturing, quality or maintenance component" };
    if (/^LO-RFM/.test(c)) return { area: "Retail and Fashion", cross: false, why: "Retail component" };
    if (/^LO-MD/.test(c)) return { area: "Master data", cross: true, why: "Master data is used by every line of business" };
    if (/^(CA-TS|CA-CPD|PPM|PS)/.test(c)) return { area: "Professional Services", cross: false, why: "Project and services component" };
    if (/^PSM/.test(c)) return { area: "Public Sector", cross: false, why: "Public sector component" };
    return { area: "Platform and migration", cross: true, why: "Cross-application platform, analytics or migration component" };
  }

  const idRe = /^([1-6][0-9A-Z]{2}|[BJ][0-9A-Z]{2})$/;

  function countriesIn(text) {
    const out = new Set();
    const t = String(text || "");
    for (const [code, name] of Object.entries(countries)) {
      if (new RegExp("\\b" + name.replace(/ /g, "\\s+") + "\\b", "i").test(t)) out.add(code);
    }
    const m = t.match(/countr(?:y|ies)\s*[:=]\s*([A-Za-z ,;\/]+)/i);
    if (m) for (const part of m[1].split(/[;,\/]/)) { const p = part.trim().toUpperCase(); if (countries[p]) out.add(p); }
    return Array.from(out);
  }

  // Parse a CBC "View Solution Scope" export (CSV or tab-separated), a pasted list of IDs, or text pulled from a PDF.
  function parseScope(text, opts) {
    const o = opts || {};
    const raw = String(text || "");
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = []; const found = new Set();
    const add = (id, name, area, country) => { id = id.toUpperCase(); if (found.has(id)) return; found.add(id); const cat = catalogue[id] || []; items.push({ id, name: name || cat[0] || "Scope item " + id, area: area || cat[1] || "Unknown", country: country || "" }); };
    if (!lines.length) return { items, countries: [] };
    const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
    const head = lines[0].split(sep).map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
    const col = (re) => head.findIndex((h) => re.test(h));
    const idCol = col(/scope\s*item(\s*(id|code))?$|^id$|^item$/), nameCol = col(/name|description|title/), lobCol = col(/line of business|lob|business area|^area/), ctyCol = col(/country|region/);
    if (idCol >= 0 && !o.pdf) {
      for (const line of lines.slice(1)) { const c = line.split(sep).map((s) => s.replace(/^"|"$/g, "").trim()); if (c[idCol] && idRe.test(c[idCol].toUpperCase())) add(c[idCol], c[nameCol], c[lobCol], c[ctyCol]); }
    } else {
      // Free text: an ID followed by a capitalised name, or bare IDs separated by commas, spaces or new lines.
      const re = /\b([1-6][0-9A-Z]{2}|[BJ][0-9A-Z]{2})\b(?:\s*[-:–]?\s+([A-Z][A-Za-z0-9 ,'&\/()-]{6,90}?))?(?=\s{2,}|\s*[\n\t,;]|\s+\b(?:[1-6][0-9A-Z]{2}|[BJ][0-9A-Z]{2})\b|$)/g;
      let m; const plain = raw.replace(/countr(?:y|ies)\s*[:=][^\n]*/gi, "");
      while ((m = re.exec(plain))) { if (/^(AND|THE|FOR|NOT|SAP|CBC|PDF|CSV|USD|AUD|EUR|GBP|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)$/.test(m[1])) continue; add(m[1], m[2] ? m[2].trim() : ""); }
    }
    const cs = new Set(countriesIn(raw));
    for (const it of items) { const k = (it.country || "").toUpperCase(); if (countries[k]) cs.add(k); else { const n = Object.entries(countries).find(([, v]) => v.toLowerCase() === (it.country || "").toLowerCase()); if (n) cs.add(n[0]); } }
    return { items, countries: Array.from(cs) };
  }

  const sample = { items: Object.keys(catalogue).slice(0, 12).map((id) => ({ id, name: catalogue[id][0], area: catalogue[id][1], country: "" })), countries: ["AU", "BR"], label: "sample" };

  function impact(component, scope) {
    const k = classify(component);
    const areas = new Set(scope.items.map((i) => i.area));
    if (k.country) return scope.countries.includes(k.country) ? { status: "hit", label: "Likely affected", why: k.why + ", one of your countries" } : { status: "out", label: "Not in your scope", why: k.why + ", not one of your countries" };
    if (k.cross) return { status: "cross", label: "Cross-application", why: k.why };
    if (areas.has(k.area)) return { status: "hit", label: "Likely affected", why: k.why + "; you run " + k.area };
    return { status: "out", label: "Not in your scope", why: k.why + "; no " + k.area + " scope items" };
  }

  return { catalogue, countries, classify, parseScope, sample, impact };
})();
