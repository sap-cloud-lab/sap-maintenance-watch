// SAP S/4HANA Cloud Public Edition, Test Data Refresh schedule for customers.
// Transcribed from the SAP document (version November 2026). Plain dates, inclusive.
window.sapTdrSchedule = {
  source: {
    title: "SAP S/4HANA Cloud Public Edition, Test Data Refresh – Schedule for Customers",
    documentVersion: "November 2026",
    pageUrl: "https://www.sap.com/documents/2023/08/d0ed9630-837e-0010-bca6-c68f7e60039b.html",
    pdfUrl: "https://www.sap.com/docs/download/2023/08/d0ed9630-837e-0010-bca6-c68f7e60039b.pdf",
    transcribedOn: "2026-11-16",
    disclaimer: "This is the current state of planning and may be changed by SAP at any time without notice. All dates are proposed dates."
  },
  rules: [
    "Refresh slots normally start on a Monday and run four days. Some weeks have no slot, or a later start, because of SAP operational availability.",
    "No refresh can run during a Release Upgrade Period or a Maintenance Period.",
    "SAP delivers the service only on the published dates. No exceptions are possible.",
    "A successful readiness check is required before SAP confirms the service date.",
    "Final confirmation must be made at least on the Wednesday before the desired start date."
  ],
  blocks: [
    { kind: "release-upgrade-period", start: "2026-07-01", end: "2026-08-30", label: "Release Upgrade Period (2608)" },
    { kind: "tdr", start: "2026-08-31", end: "2026-09-03" },
    { kind: "maintenance-period", start: "2026-09-04", end: "2026-09-20" },
    { kind: "tdr", start: "2026-09-21", end: "2026-09-24" },
    { kind: "maintenance-period", start: "2026-10-01", end: "2026-10-18" },
    { kind: "tdr", start: "2026-10-19", end: "2026-10-22" },
    { kind: "tdr", start: "2026-10-26", end: "2026-10-29" },
    { kind: "maintenance-period", start: "2026-11-01", end: "2026-11-15" },
    { kind: "tdr", start: "2026-11-16", end: "2026-11-19" },
    { kind: "tdr", start: "2026-11-23", end: "2026-11-26" },
    { kind: "maintenance-period", start: "2026-12-01", end: "2026-12-13" },
    { kind: "tdr", start: "2026-12-14", end: "2026-12-17" },
    { kind: "release-upgrade-period", start: "2027-01-01", end: "2027-02-28", label: "Release Upgrade Period (2702)" },
    { kind: "maintenance-period", start: "2027-03-01", end: "2027-03-14" },
    { kind: "tdr", start: "2027-03-15", end: "2027-03-18" },
    { kind: "tdr", start: "2027-03-30", end: "2027-04-02" },
    { kind: "maintenance-period", start: "2027-04-05", end: "2027-04-18" },
    { kind: "tdr", start: "2027-04-19", end: "2027-04-22" },
    { kind: "tdr", start: "2027-04-26", end: "2027-04-29" },
    { kind: "maintenance-period", start: "2027-05-03", end: "2027-05-16" },
    { kind: "tdr", start: "2027-05-18", end: "2027-05-21", note: "Later start (Tuesday) as drawn in the SAP calendar" },
    { kind: "tdr", start: "2027-05-24", end: "2027-05-27" },
    { kind: "tdr", start: "2027-05-31", end: "2027-06-03" },
    { kind: "maintenance-period", start: "2027-06-07", end: "2027-06-20" },
    { kind: "tdr", start: "2027-06-21", end: "2027-06-24" },
    { kind: "tdr", start: "2027-06-28", end: "2027-06-30", note: "Drawn to month end; continuation into July is outside the document" }
  ]
};
