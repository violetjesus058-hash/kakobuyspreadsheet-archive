export const productRel = "nofollow sponsored noopener noreferrer";
export const communityRel = "noopener noreferrer";

export function catalog(filters = {}, campaign = "catalog") {
  const url = new URL("https://productsite-8wf.pages.dev/");
  url.searchParams.set("view", "styles");
  url.searchParams.set("platform", "kakobuy");
  for (const key of ["category", "brand"]) {
    const value = filters?.[key];
    if (typeof value === "string" && value.trim())
      url.searchParams.set(key, value.trim());
  }
  url.searchParams.set("utm_source", "kakobuy_archive");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", campaign || "catalog");
  return url.toString();
}

export function filterRecords(
  records,
  { query = "", type = "all", status = "all" } = {},
) {
  const terms = String(query ?? "")
    .toLocaleLowerCase("en")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return records.filter((record) => {
    if (type !== "all" && record.type !== type) return false;
    if (status !== "all" && record.status !== status) return false;
    const haystack = [
      record.id,
      record.title,
      record.publisher,
      record.author,
      record.summary,
      record.provenance,
      ...(record.keywords || []),
    ]
      .join(" ")
      .toLocaleLowerCase("en");
    return terms.every((term) => haystack.includes(term));
  });
}

export function archiveStats(records) {
  const stats = {
    total: records.length,
    checked: 0,
    unverified: 0,
    superseded: 0,
    dead: 0,
    sampled: 0,
    lastCheck: null,
  };
  for (const record of records) {
    if (record.status === "source-checked") stats.checked++;
    else if (["unverified", "superseded", "dead"].includes(record.status))
      stats[record.status]++;
    stats.sampled +=
      Number.isSafeInteger(record.productLinksTested) &&
      record.productLinksTested > 0
        ? record.productLinksTested
        : 0;
    if (
      record.checkedAt &&
      (!stats.lastCheck || record.checkedAt > stats.lastCheck)
    )
      stats.lastCheck = record.checkedAt;
  }
  return stats;
}

export function recordPath(record) {
  return "/records/" + record.slug;
}
export function dateLabel(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return "Not recorded";
  const parsed = new Date(date + "T00:00:00Z");
  if (
    !Number.isFinite(parsed.valueOf()) ||
    parsed.toISOString().slice(0, 10) !== date
  )
    return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
export function allRevisions(records) {
  return records
    .flatMap((record) =>
      (record.revisions || []).map((revision, index) => ({
        ...revision,
        recordId: record.id,
        recordTitle: record.title,
        href: recordPath(record),
        key: record.id + "-" + index,
      })),
    )
    .sort(
      (a, b) =>
        b.at.localeCompare(a.at) || b.recordId.localeCompare(a.recordId),
    );
}
export function validChanges(revision) {
  return (revision.changes || []).filter(
    (change) =>
      typeof change.field === "string" && change.before !== change.after,
  );
}
