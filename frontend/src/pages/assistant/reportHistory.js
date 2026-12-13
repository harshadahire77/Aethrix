
/* ==========================================
   AETHRIX — REPORT HISTORY STORAGE
   Temporary storage for synthetic reports
========================================== */

export const REPORT_FIELDS = [
  ["crop", "Crop name"],
  ["sowing_date", "Sowing date"],
  ["growth_stage", "Growth stage"],
  ["symptom", "Symptoms"],
  ["area_affected", "Affected area"],
  ["since_when", "Since when"],
];

export const HISTORY_EVENT =
  "aethrix:report-history-changed";

// ==========================================
// USER-SPECIFIC STORAGE KEY
// ==========================================

function keyFor(userId) {
  if (typeof userId !== "string" || !userId) {
    throw new Error(
      "Sign in to access report history."
    );
  }

  return `aethrix.synthetic-report-history.v1.${encodeURIComponent(userId)}`;
}

// ==========================================
// VALIDATE COMPLETED REPORT
// ==========================================

export function isCompleteConfirmed(turn) {
  return (
    turn?.confirmed === true &&
    typeof turn.session_id === "string" &&
    !!turn.session_id &&
    REPORT_FIELDS.every(
      ([key]) =>
        typeof turn.report?.[key] === "string" &&
        turn.report[key].trim()
    )
  );
}

// ==========================================
// READ SAVED REPORTS
// ==========================================

export function readReportHistory(
  userId,
  storage = globalThis.localStorage
) {
  const raw = storage.getItem(keyFor(userId));

  if (raw === null) {
    return [];
  }

  const records = JSON.parse(raw);

  if (
    !Array.isArray(records) ||
    records.some(
      (record) => !isCompleteConfirmed(record)
    )
  ) {
    throw new Error(
      "Saved report history is invalid."
    );
  }

  return records.sort((a, b) =>
    String(b.saved_at).localeCompare(
      String(a.saved_at)
    )
  );
}

// ==========================================
// AUTOMATICALLY SAVE CONFIRMED REPORT
// ==========================================

export function saveConfirmedReport(
  userId,
  turn,
  storage = globalThis.localStorage
) {
  if (!isCompleteConfirmed(turn)) {
    throw new Error(
      "Complete and confirm the report first."
    );
  }

  const records = readReportHistory(
    userId,
    storage
  );

  const previous = records.find(
    (record) =>
      record.session_id === turn.session_id
  );

  const record = {
    session_id: turn.session_id,

    language: turn.language || "",

    confirmed: true,

    report: Object.fromEntries(
      REPORT_FIELDS.map(([key]) => [
        key,
        turn.report[key],
      ])
    ),

    escalation: turn.escalation
      ? {
          requires_escalation:
            turn.escalation.requires_escalation === true,

          flagged:
            turn.escalation.flagged === true,

          reasons: Array.isArray(
            turn.escalation.reasons
          )
            ? turn.escalation.reasons.map(String)
            : [],

          matched_rules: Array.isArray(
            turn.escalation.matched_rules
          )
            ? turn.escalation.matched_rules.map(String)
            : [],

          rule_version:
            turn.escalation.rule_version || "",

          message:
            turn.escalation.message || "",
        }
      : null,

    saved_at:
      previous?.saved_at ||
      new Date().toISOString(),
  };

  // Prevent duplicate reports using session ID.

  const updatedRecords = [
    record,
    ...records.filter(
      (item) =>
        item.session_id !== record.session_id
    ),
  ];

  storage.setItem(
    keyFor(userId),
    JSON.stringify(updatedRecords)
  );

  // Notify the dashboard of a new report.

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event(HISTORY_EVENT)
    );
  }

  return record;
}
