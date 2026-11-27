#!/usr/bin/env node
// Pulls the SAP What's New Viewer entries for SAP S/4HANA Cloud Public Edition and writes whatsnew.json.
// Source: https://help.sap.com/whats-new/7d3d11840a6543329e72391cf4d48e2d (public, no login).
// Run: node scripts/fetch-whatsnew.mjs   (writes ./whatsnew.json next to index.html)

import { writeFile, readFile } from "node:fs/promises";

const ROOT = new URL("../", import.meta.url);
const OUT = new URL("whatsnew.json", ROOT);
const VIEWER_LOIO = "7d3d11840a6543329e72391cf4d48e2d";
const BASE = "https://help.sap.com";
// Release families to keep. Add "2702" when SAP starts publishing it.
const KEEP = (process.env.WN_RELEASES || "2602,2608,2702").split(",").map((s) => s.trim());

const headers = { accept: "application/json", "content-type": "application/json", "user-agent": "sap-maintenance-watch/2.0 (+https://sap-cloud-lab.github.io/sap-maintenance-watch/)" };

const cfgRes = await fetch(`${BASE}/http.svc/whatsnewconfig?loio=${VIEWER_LOIO}&version=1&language=en-US&state=PRODUCTION`, { headers });
if (!cfgRes.ok) throw new Error(`whatsnewconfig ${cfgRes.status}`);
const cfg = await cfgRes.json();
const cols = cfg.data.structureConfig;
const col = (id) => cols.find((c) => c.columnId === id);
const allVersions = col("Version").queryValue;
const deliverableVersions = col("deliverable.version").queryValue;
const outputLoios = col("outputloio").queryValue;
const versions = allVersions.filter((v) => KEEP.some((k) => v.includes(" " + k)));

const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const docOf = (h) => { const m = String(h || "").match(/href="([0-9a-f]{32})\.html"/); return m ? m[1] : null; };

const entries = [];
const versionInfo = [];
for (const v of versions) {
  let from = 0, total = Infinity, count = 0; const dates = new Set();
  while (from < total) {
    const body = {
      from, size: 500, state: "PRODUCTION", locale: "en-US",
      columns: [
        ...["Line_of_Business", "Business_Area", "Business_Capability", "Title", "Configuration_Information", "Description", "Action", "Type", "Category", "Reference_Number", "Scope_Item", "Application_Component", "Functional_Localization", "User_Type"].map((name) => ({ name, query: [] })),
        { name: "Version", query: [encodeURIComponent(v)] },
        { name: "deliverable.version", tableSearch: 0, query: deliverableVersions },
        { name: "outputloio", tableSearch: 0, query: outputLoios },
        { name: "Valid_as_Of", tableSearch: 0, dateFrom: "", dateTo: "", unscheduledItems: false },
        { name: "Latest_Revision", tableSearch: 0, dateFrom: "", dateTo: "", unscheduledItems: false }
      ],
      sort: [{ name: "Line_of_Business", direction: "ASC" }, { name: "Business_Area", direction: "ASC" }, { name: "Title", direction: "ASC" }]
    };
    const res = await fetch(`${BASE}/http.svc/whatsnew`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`whatsnew ${res.status} for ${v}`);
    const j = await res.json();
    const rows = j.data?.results || [];
    total = j.data?.total ?? rows.length;
    for (const x of rows) {
      dates.add(x.Valid_as_Of);
      entries.push({
        version: v.replace("SAP S/4HANA Cloud Public Edition ", ""),
        dv: x["deliverable.version"],
        id: strip(x.Configuration_Information),
        title: strip(x.Title),
        desc: strip(x.Description).replace(/\s*What's New Document\s*$/, "").slice(0, 700),
        doc: docOf(x.Description),
        loio: x.outputloio,
        valid: x.Valid_as_Of,
        rev: x.Latest_Revision,
        lob: (x.Line_of_Business || []).join("; "),
        area: (x.Business_Area || []).join("; "),
        cap: (x.Business_Capability || []).join("; "),
        action: (x.Action || []).join("; "),
        type: (x.Type || []).join("; "),
        cat: (x.Category || []).join("; "),
        comp: (x.Application_Component || []).join("; "),
        scope: (x.Scope_Item || []).filter((s) => s && s !== "n/a").join(" "),
        loc: (x.Functional_Localization || []).join("; "),
        tech: strip(x.Reference_Number)
      });
    }
    count += rows.length;
    from += 500;
    if (!rows.length) break;
  }
  versionInfo.push({ version: v.replace("SAP S/4HANA Cloud Public Edition ", ""), count, validAsOf: Array.from(dates).sort()[0] || null });
  console.error(`${v}: ${count}`);
}

const out = {
  source: { title: "SAP What's New Viewer, SAP S/4HANA Cloud Public Edition", viewerUrl: `${BASE}/whats-new/${VIEWER_LOIO}`, docBase: `${BASE}/docs/SAP_S4HANA_CLOUD/` },
  fetchedAt: new Date().toISOString(),
  versions: versionInfo,
  entries
};
let previous = null;
try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch { /* first run */ }
const changed = !previous || JSON.stringify(previous.versions) !== JSON.stringify(out.versions) || previous.entries.length !== out.entries.length;
if (changed || process.env.WN_FORCE === "true") {
  await writeFile(OUT, JSON.stringify(out) + "\n", "utf8");
  console.error(`whatsnew.json written: ${entries.length} entries across ${versionInfo.length} levels`);
} else {
  console.error("whatsnew.json unchanged");
}
console.log(JSON.stringify({ changed, entries: entries.length, versions: versionInfo }));
