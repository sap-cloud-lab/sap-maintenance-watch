#!/usr/bin/env node
// Writes status.json: when the daily refresh last ran, what it found, and whether each SAP source answered.
// The page reads this file for "Sources checked" and the Sources section. It changes on every run on purpose.

import { readFile, writeFile } from "node:fs/promises";

const ROOT = new URL("../", import.meta.url);
const read = async (rel, fallback) => { try { return JSON.parse(await readFile(new URL(rel, ROOT), "utf8")); } catch { return fallback; } };

const report = await read("tmp/sap-watch-refresh-report.json", null);
const state = await read("source-state.json", {});
const whatsnew = await read("whatsnew.json", null);

const sydney = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(", ", "T");
const now = new Date();

const tracked = (report?.trackedSources || state.automation?.trackedSources || []).map((s) => ({
  id: s.id, title: s.title || s.id, url: s.url, status: s.status, httpStatus: s.httpStatus ?? null, changed: Boolean(s.changed), lastChangedAt: s.lastChangedAt || null
}));

const status = {
  checkedAt: now.toISOString(),
  checkedAtSydney: sydney(now),
  runUrl: process.env.RUN_URL || null,
  steps: { whatsnew: process.env.WHATSNEW_OUTCOME || "unknown", sources: process.env.SOURCES_OUTCOME || "unknown" },
  whatsnew: whatsnew ? { fetchedAt: whatsnew.fetchedAt, entries: whatsnew.entries.length, levels: whatsnew.versions } : null,
  sources: tracked,
  changesThisRun: (report?.changes || []).map((c) => ({ id: c.id, title: c.title }))
};

await writeFile(new URL("status.json", ROOT), JSON.stringify(status, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ checkedAtSydney: status.checkedAtSydney, sources: tracked.length, whatsnewEntries: status.whatsnew?.entries ?? 0, changes: status.changesThisRun.length }));
