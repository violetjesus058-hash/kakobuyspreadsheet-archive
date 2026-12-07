import assert from "node:assert/strict";
import { nextTick } from "vue";
import {
  records,
  types,
  statuses,
  footerCategories,
  footerBrands,
} from "../.vitepress/theme/site-data.js";
import {
  catalog,
  filterRecords,
  archiveStats,
  dateLabel,
  allRevisions,
  validChanges,
} from "../.vitepress/theme/logic.mjs";
import {
  find,
  text,
  mount,
  buttons,
  inputs,
  setInput,
  cleanup,
} from "./vue-test-harness.mjs";

const filterCases = [
  {},
  ...footerCategories.map((c) => ({ category: c.value })),
  ...footerBrands.map((b) => ({ brand: b.value })),
];
for (const filters of filterCases) {
  const url = new URL(catalog(filters, "interaction_check"));
  assert.deepEqual([...url.searchParams].slice(0, 2), [
    ["view", "styles"],
    ["platform", "kakobuy"],
  ]);
  assert.equal(url.searchParams.get("utm_source"), "kakobuy_archive");
  assert.equal(url.searchParams.get("utm_medium"), "referral");
  assert.equal(url.searchParams.get("utm_campaign"), "interaction_check");
  for (const [key, value] of Object.entries(filters))
    assert.equal(url.searchParams.get(key), value);
}
assert.equal(
  new URL(
    catalog({ platform: "oopbuy", qc: "available", collection: "made-up" }),
  ).searchParams.get("platform"),
  "kakobuy",
);
assert.equal(
  new URL(catalog({ qc: "available" })).searchParams.has("qc"),
  false,
);
assert.equal(
  new URL(catalog({ category: null })).searchParams.has("category"),
  false,
);
assert.equal(
  new URL(catalog({}, "")).searchParams.get("utm_campaign"),
  "catalog",
);
assert.equal(filterRecords(records, { query: "   " }).length, records.length);
assert.equal(
  filterRecords(records, { query: records[0].id.toLowerCase() }).length,
  1,
);
const publisherQuery = records[0].publisher.toUpperCase();
assert.ok(
  filterRecords(records, { query: publisherQuery }).includes(records[0]),
);
assert.equal(
  filterRecords(records, { query: '\"<script> impossible 🎟' }).length,
  0,
);
assert.equal(filterRecords(records, { query: null }).length, records.length);
assert.equal(filterRecords(records, { type: "not-a-type" }).length, 0);
assert.deepEqual(archiveStats([]), {
  total: 0,
  checked: 0,
  unverified: 0,
  superseded: 0,
  dead: 0,
  sampled: 0,
  lastCheck: null,
});
const fixture = [
  "source-checked",
  "unverified",
  "superseded",
  "dead",
  "unknown",
].map((status, i) => ({
  status,
  checkedAt: "2026-12-0" + (i + 1),
  productLinksTested: i,
}));
assert.deepEqual(archiveStats(fixture), {
  total: 5,
  checked: 1,
  unverified: 1,
  superseded: 1,
  dead: 1,
  sampled: 10,
  lastCheck: "2026-12-05",
});
assert.equal(
  archiveStats([{ status: "total", productLinksTested: -1 }]).total,
  1,
);
for (const bad of ["", null, undefined, "2026-99-99", "2026-02-30", "no date"])
  assert.equal(dateLabel(bad), "Not recorded");
assert.equal(dateLabel("2026-12-07"), "07 Dec 2026");
assert.equal(
  validChanges({
    changes: [
      { field: "status", before: "unverified", after: "source-checked" },
      { field: "title", before: "same", after: "same" },
    ],
  }).length,
  1,
);
const revisionTotal = records.reduce(
  (total, record) => total + record.revisions.length,
  0,
);
assert.equal(allRevisions(records).length, revisionTotal);
const sortedRevisions = allRevisions(records);
for (let i = 1; i < sortedRevisions.length; i++)
  assert.ok(sortedRevisions[i - 1].at >= sortedRevisions[i].at);
assert.equal(
  archiveStats(records).sampled,
  records.reduce((total, record) => total + record.productLinksTested, 0),
);

const rows = (view) =>
  find(
    view.root,
    (n) => n.type === "article" && n.props.class === "record-row",
  );
const selects = (view) => find(view.root, (n) => n.type === "select");
const choose = (node, value) => node.props["onUpdate:modelValue"](value);
const panels = (view) =>
  find(view.root, (n) => n.props.class === "revision-evidence");
const visiblePanels = (view) =>
  panels(view).filter((n) => n.style.display !== "none");
function compliantCatalogAnchors(view) {
  for (const anchor of find(
    view.root,
    (n) =>
      n.type === "a" &&
      String(n.props.href).startsWith("https://productsite-8wf.pages.dev/"),
  )) {
    const url = new URL(anchor.props.href);
    assert.equal(url.searchParams.get("platform"), "kakobuy");
    assert.equal(url.searchParams.get("utm_source"), "kakobuy_archive");
    assert.equal(anchor.props.target, "_blank");
    assert.equal(anchor.props.rel, "nofollow sponsored noopener noreferrer");
  }
}
try {
  const view = await mount("ArchiveFinder");
  assert.equal(rows(view).length, records.length);
  setInput(
    inputs(view)[0],
    "  " + publisherQuery.split(" ").join("   ") + "  ",
  );
  await nextTick();
  assert.equal(
    rows(view).length,
    filterRecords(records, { query: publisherQuery }).length,
  );
  choose(selects(view)[0], "category-index");
  await nextTick();
  assert.equal(
    rows(view).length,
    filterRecords(records, { query: publisherQuery, type: "category-index" })
      .length,
  );
  buttons(view, (n) => text(n).includes("Reset filters"))[0].props.onClick();
  await nextTick();
  assert.equal(rows(view).length, records.length);
  assert.equal(inputs(view)[0].value, "");
  for (const type of types) {
    choose(selects(view)[0], type.key);
    await nextTick();
    assert.equal(
      rows(view).length,
      records.filter((r) => r.type === type.key).length,
    );
    choose(selects(view)[1], "unverified");
    await nextTick();
    assert.equal(
      rows(view).length,
      records.filter((r) => r.type === type.key && r.status === "unverified")
        .length,
    );
    choose(selects(view)[1], "all");
    await nextTick();
  }
  choose(selects(view)[0], "all");
  for (const status of statuses) {
    choose(selects(view)[1], status.key);
    await nextTick();
    assert.equal(
      rows(view).length,
      records.filter((r) => r.status === status.key).length,
    );
  }
  buttons(view, (n) => text(n).includes("Reset filters"))[0].props.onClick();
  await nextTick();
  setInput(inputs(view)[0], "<script> x ".repeat(50));
  await nextTick();
  assert.equal(rows(view).length, 0);
  assert.ok(text(view.root).includes("No record meets those filters."));
  assert.equal(find(view.root, (n) => n.type === "script").length, 0);
  const scoped = await mount("ArchiveFinder", {
    initialType: "category-index",
  });
  assert.equal(
    rows(scoped).length,
    records.filter((r) => r.type === "category-index").length,
  );
  choose(selects(scoped)[0], "catalog-viewer");
  await nextTick();
  assert.equal(
    rows(scoped).length,
    records.filter((r) => r.type === "catalog-viewer").length,
  );
  buttons(scoped, (n) => text(n).includes("Reset filters"))[0].props.onClick();
  await nextTick();
  assert.equal(
    rows(scoped).length,
    records.filter((r) => r.type === "category-index").length,
  );
  assert.equal(rows(view).length, 0, "Finder instances must not share state");
  scoped.app.unmount();
  view.app.unmount();

  const revisions = await mount("RevisionLog");
  assert.equal(buttons(revisions).length, revisionTotal);
  assert.equal(
    panels(revisions).length,
    revisionTotal,
    "Closed controls retain their panel targets",
  );
  assert.equal(visiblePanels(revisions).length, 0);
  for (const button of buttons(revisions)) {
    assert.equal(button.props["aria-expanded"], false);
    assert.equal(
      find(revisions.root, (n) => n.props.id === button.props["aria-controls"])
        .length,
      1,
    );
    button.props.onClick();
    await nextTick();
    assert.equal(button.props["aria-expanded"], true);
  }
  assert.equal(visiblePanels(revisions).length, revisionTotal);
  compliantCatalogAnchors(revisions);
  const first = buttons(revisions)[0];
  first.props.onClick();
  await nextTick();
  assert.equal(first.props["aria-expanded"], false);
  assert.equal(visiblePanels(revisions).length, revisionTotal - 1);
  assert.equal(panels(revisions).length, revisionTotal);
  revisions.app.unmount();
  const single = await mount("RevisionLog", { recordId: records[0].id });
  assert.equal(buttons(single).length, records[0].revisions.length);
  single.app.unmount();
  const unknown = await mount("RevisionLog", { recordId: "UNKNOWN-TEST-ID" });
  assert.equal(buttons(unknown).length, 0);
  assert.ok(text(unknown.root).includes("No revision"));
  unknown.app.unmount();

  // A memory-only fixture tests later field differences; never persisted or shipped as a real audit.
  records[0].revisions.push({
    at: "2030-01-01",
    kind: "update",
    title: "Synthetic test only",
    note: "Not an archive observation",
    evidenceUrls: [records[0].sourceUrl],
    changes: [
      { field: "testField", before: "before fixture", after: "after fixture" },
    ],
  });
  try {
    const differences = await mount("RevisionLog", { recordId: records[0].id });
    assert.ok(text(differences.root).includes("before fixture"));
    assert.ok(text(differences.root).includes("after fixture"));
    assert.equal(find(differences.root, (n) => n.type === "del").length, 1);
    assert.equal(find(differences.root, (n) => n.type === "ins").length, 1);
    differences.app.unmount();
  } finally {
    records[0].revisions.pop();
  }

  for (const record of records) {
    const dossier = await mount("RecordDossier", { recordId: record.id });
    assert.equal(find(dossier.root, (n) => n.type === "h1").length, 1);
    for (const field of [
      "Provenance",
      "Inclusion Rationale",
      "Audit Scope",
      "Curator Note",
    ])
      assert.ok(text(dossier.root).includes(field));
    assert.ok(text(dossier.root).includes("Not measured"));
    compliantCatalogAnchors(dossier);
    dossier.app.unmount();
  }
  const board = await mount("StatusBoard", { detailed: true });
  assert.ok(
    text(board.root).includes(
      archiveStats(records).sampled + " product links sampled",
    ),
  );
  assert.ok(text(board.root).includes("No automated or continuous monitoring"));
  board.app.unmount();
  const footer = await mount("SiteFooter");
  compliantCatalogAnchors(footer);
  footer.app.unmount();
  console.log(
    `PASS: ${filterCases.length} attributed catalog filters; search/date/status boundaries; real Vue combined finder/empty/reset/scoped isolation; revision panel existence/expand/collapse/evidence and memory-only diff fixture; ${records.length} dossiers; status board and footer links.`,
  );
} finally {
  await cleanup();
}
