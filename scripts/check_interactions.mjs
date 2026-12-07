import assert from "node:assert/strict";
import { nextTick } from "vue";
import {
  records,
  types,
  statuses,
  footerCategories,
  footerBrands,
  faq,
} from "../.vitepress/theme/site-data.js";
import { catalogCategories } from "../.vitepress/theme/catalog-data.js";
import {
  catalog,
  filterRecords,
  archiveStats,
  dateLabel,
  allRevisions,
  validChanges,
  productRel,
  recordPath,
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

const hasClass = (node, name) =>
  String(node.props.class || "")
    .split(/\s+/)
    .includes(name);
const normalizedText = (node) => text(node).replace(/\s+/g, " ").trim();
const withClass = (node, name) => find(node, (n) => hasClass(n, name));
assert.equal(catalogCategories.length, 8, "Eight original category shortcuts");
assert.equal(new Set(catalogCategories.map((item) => item.key)).size, 8);
for (const item of catalogCategories) {
  for (const field of ["key", "label", "category", "image", "alt", "note"])
    assert.ok(typeof item[field] === "string" && item[field].trim(), field);
  assert.match(item.key, /^[a-z][a-z0-9-]*$/);
  assert.equal(item.image, "/images/categories/" + item.key + ".webp");
  assert.match(item.alt, /original unbranded editorial illustration/i);
  assert.match(item.alt, /not an actual product or QC photo/i);
}
function assertCategoryCards(view) {
  const cards = withClass(view.root, "category-card");
  assert.equal(cards.length, catalogCategories.length);
  assert.equal(
    withClass(view.root, "category-section").length,
    1,
    "One category section, distinct from the archive finder",
  );
  assert.equal(
    cards.flatMap((card) => find(card, (n) => n.type === "img")).length,
    catalogCategories.length,
  );
  for (const [index, item] of catalogCategories.entries()) {
    const card = cards[index];
    assert.equal(card.type, "a");
    assert.equal(
      card.props.href,
      catalog({ category: item.category }, "category_" + item.key),
    );
    const url = new URL(card.props.href);
    assert.equal(
      url.origin + url.pathname,
      "https://productsite-8wf.pages.dev/",
    );
    assert.deepEqual(
      [...url.searchParams],
      [
        ["view", "styles"],
        ["platform", "kakobuy"],
        ["category", item.category],
        ["utm_source", "kakobuy_archive"],
        ["utm_medium", "referral"],
        ["utm_campaign", "category_" + item.key],
      ],
    );
    assert.equal(card.props.target, "_blank");
    assert.equal(card.props.rel, productRel);
    assert.equal(card.props.rel, "nofollow sponsored noopener noreferrer");
    assert.equal(
      normalizedText(withClass(card, "category-title")[0]),
      item.label,
    );
    assert.equal(
      normalizedText(withClass(card, "category-note")[0]),
      item.note,
    );
    assert.match(normalizedText(card), /Open catalog.*\(new tab\)/);
    const images = find(card, (n) => n.type === "img");
    assert.equal(images.length, 1);
    assert.equal(images[0].props.src, item.image);
    assert.equal(images[0].props.alt, item.alt);
    assert.equal(String(images[0].props.width), "512");
    assert.equal(String(images[0].props.height), "512");
    assert.equal(images[0].props.loading, "lazy");
    assert.equal(images[0].props.decoding, "async");
  }
  const copy = normalizedText(withClass(view.root, "category-section")[0]);
  assert.match(copy, /EXTERNAL CATALOG \/ NOT ARCHIVE FILTERS/);
  assert.match(
    copy,
    /editorial illustrations represent categories, not photographed products/i,
  );
  assert.match(copy, /quality-control \(QC\) photos, or stock/i);
  assert.match(
    copy,
    /External catalog links are separate from the archive's source records/,
  );
}
function assertSummaryCards(view) {
  const stats = archiveStats(records);
  const expected = [
    ["/archive", String(stats.total), "Source dossiers"],
    ["#categories", String(catalogCategories.length), "Category shortcuts"],
    ["/status", dateLabel(stats.lastCheck), "Last source check"],
  ];
  const cards = withClass(view.root, "summary-card");
  assert.equal(cards.length, 3);
  assert.equal(withClass(view.root, "summary-board").length, 1);
  for (const [index, [href, value, label]] of expected.entries()) {
    const card = cards[index];
    assert.equal(card.type, "a");
    assert.equal(card.props.href, href);
    const values = withClass(card, "summary-value");
    const labels = withClass(card, "summary-label");
    assert.equal(values.length, 1);
    assert.equal(labels.length, 1);
    assert.equal(normalizedText(values[0]), value);
    assert.equal(normalizedText(labels[0]), label);
  }
  assert.equal(withClass(view.root, "stats-strip").length, 0);
  assert.equal(withClass(view.root, "audit-ledger").length, 0);
}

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
  const categories = await mount("CatalogCategories");
  assertCategoryCards(categories);
  compliantCatalogAnchors(categories);
  categories.app.unmount();

  const summary = await mount("StatusBoard", { summary: true });
  assertSummaryCards(summary);
  summary.app.unmount();

  // Memory-only inputs prove the summary is data-derived, never a shipped audit.
  const baselineStats = archiveStats(records);
  const baselineCategoryCount = catalogCategories.length;
  const fixtureYear =
    Number((baselineStats.lastCheck || "2026").slice(0, 4)) + 1;
  records.push({
    ...records[0],
    id: "SUMMARY-MEMORY-FIXTURE",
    checkedAt: fixtureYear + "-12-31",
    productLinksTested: 7,
  });
  catalogCategories.push({
    ...catalogCategories[0],
    key: "summary-memory-fixture",
  });
  let fixtureSummary;
  try {
    assert.equal(archiveStats(records).total, baselineStats.total + 1);
    assert.equal(catalogCategories.length, baselineCategoryCount + 1);
    assert.notEqual(archiveStats(records).lastCheck, baselineStats.lastCheck);
    fixtureSummary = await mount("StatusBoard", { summary: true });
    assertSummaryCards(fixtureSummary);
  } finally {
    fixtureSummary?.app.unmount();
    catalogCategories.pop();
    records.pop();
  }
  assert.deepEqual(archiveStats(records), baselineStats);
  assert.equal(catalogCategories.length, baselineCategoryCount);

  const home = await mount("HomePage");
  assertCategoryCards(home);
  assertSummaryCards(home);
  for (const id of [
    "accessions",
    "accessions-title",
    "editorial-title",
    "recent-title",
  ])
    assert.equal(find(home.root, (n) => n.props.id === id).length, 0, id);
  for (const name of [
    "accessions-section",
    "archive-finder",
    "type-index",
    "editorial-section",
    "editorial-panel",
    "recent-section",
    "revision-log",
    "revision-entry",
    "revision-evidence",
  ])
    assert.equal(withClass(home.root, name).length, 0, name);
  const homeCopy = normalizedText(home.root);
  for (const removedCopy of [
    "THE SOURCE LIBRARY",
    "Less guesswork about the source.",
    "Search local source records by ID, publisher or keyword. These are resource dossiers—not product search results.",
    "SEARCH THE ACCESSIONS",
    "BROWSE SOURCE FORMATS",
    "WHAT MAKES THIS AN ARCHIVE?",
    "The notes matter as much as the link.",
    "A resource may call itself a spreadsheet while actually being a catalog or a page of category links. We record the format we could inspect, the source we read and the questions still open.",
    `The current collection contains ${records.length} dossiers. Direct master sheets, batch logs and original community curations remain coverage gaps—not invitations to invent a record.`,
    "Why this index exists",
    "IN EVERY SOURCE DOSSIER",
    "Provenance",
    "Where the resource came from.",
    "Inclusion Rationale",
    "Why it belongs in this collection.",
    "Audit Scope",
    "What was—and was not—checked.",
    "Curator Note",
    "How to read it without overreaching.",
    "Read a complete source dossier",
    "ACTUAL ACCESSION NOTES",
    "What was added, and why.",
    "All revision notes",
    "Inspect record evidence",
    "These are first local accessions. No earlier source versions, product migrations or continuous monitoring are implied.",
    ...records.flatMap((record) => [
      record.title,
      record.summary,
      ...record.revisions.flatMap((revision) => [
        revision.title,
        revision.note,
      ]),
    ]),
  ])
    assert.ok(
      !homeCopy.includes(removedCopy),
      "Removed homepage copy: " + removedCopy,
    );
  assert.equal(rows(home).length, 0);
  assert.equal(inputs(home).length, 0);
  assert.equal(selects(home).length, 0);
  assert.equal(panels(home).length, 0);
  const heroes = withClass(home.root, "hero");
  assert.equal(heroes.length, 1);
  const sourceLinks = find(
    heroes[0],
    (n) =>
      n.type === "a" && normalizedText(n).startsWith("Explore source records"),
  );
  assert.equal(sourceLinks.length, 1);
  assert.equal(sourceLinks[0].props.href, "/archive");
  assert.equal(
    find(home.root, (n) => n.type === "a" && n.props.href === "#accessions")
      .length,
    0,
  );
  assert.equal(withClass(home.root, "reading-section").length, 1);
  const readingCards = withClass(home.root, "reading-card");
  assert.equal(readingCards.length, 3);
  assert.deepEqual(
    readingCards.map((card) =>
      normalizedText(find(card, (n) => n.type === "h3")[0]),
    ),
    [
      "Keep the original product link",
      "Read QC in the right context",
      "Plan for both payment stages",
    ],
  );
  const scope = withClass(home.root, "scope-banner");
  assert.equal(scope.length, 1);
  assert.match(
    normalizedText(scope[0]),
    /A checked source is not a checked inventory\./,
  );
  assert.ok(
    normalizedText(scope[0]).includes(
      dateLabel(archiveStats(records).lastCheck),
    ),
  );
  assert.ok(
    normalizedText(scope[0]).includes(
      archiveStats(records).sampled + " product links sampled.",
    ),
  );
  assert.equal(
    find(scope[0], (n) => n.type === "a" && n.props.href === "/status").length,
    1,
  );
  const community = withClass(home.root, "community-section");
  assert.equal(community.length, 1);
  assert.match(normalizedText(community[0]), /Have a source we should read\?/);
  assert.match(
    normalizedText(community[0]),
    /Submit a source \/ report a dead link/,
  );
  assert.equal(
    find(
      community[0],
      (n) => n.type === "a" && n.props.href === "/submit-source",
    ).length,
    1,
  );
  assert.equal(withClass(home.root, "faq-section").length, 1);
  const homeFaq = find(home.root, (n) => n.type === "details");
  assert.equal(homeFaq.length, faq.length);
  for (const [index, item] of faq.entries()) {
    assert.equal(
      normalizedText(
        find(homeFaq[index], (n) => n.type === "summary")[0],
      ).replace(/\s*\+$/, ""),
      item.question,
    );
    assert.equal(
      normalizedText(find(homeFaq[index], (n) => n.type === "p")[0]),
      item.answer,
    );
  }
  compliantCatalogAnchors(home);
  home.app.unmount();

  const view = await mount("ArchiveFinder");
  assert.equal(withClass(view.root, "archive-finder").length, 1);
  assert.equal(rows(view).length, records.length);
  assert.equal(inputs(view).length, 1);
  assert.equal(selects(view).length, 2);
  assert.deepEqual(
    selects(view)[0].options.map((option) => option.value),
    ["all", ...types.map((type) => type.key)],
  );
  assert.deepEqual(
    selects(view)[1].options.map((option) => option.value),
    ["all", ...statuses.map((status) => status.key)],
  );
  for (const [index, record] of records.entries()) {
    assert.equal(
      find(
        rows(view)[index],
        (n) =>
          n.type === "a" &&
          n.props.href === recordPath(record) &&
          normalizedText(n) === record.id,
      ).length,
      1,
    );
  }
  setInput(inputs(view)[0], records[0].id);
  choose(selects(view)[0], records[0].type);
  choose(selects(view)[1], records[0].status);
  await nextTick();
  assert.equal(rows(view).length, 1);
  buttons(view, (n) => text(n).includes("Reset filters"))[0].props.onClick();
  await nextTick();
  assert.equal(rows(view).length, records.length);
  assert.equal(inputs(view)[0].value, "");
  assert.equal(selects(view)[0].selectedIndex, 0);
  assert.equal(selects(view)[1].selectedIndex, 0);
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
  assert.equal(withClass(board.root, "summary-card").length, 0);
  assert.equal(withClass(board.root, "stats-strip").length, 1);
  assert.equal(
    find(withClass(board.root, "audit-ledger")[0], (n) => n.type === "article")
      .length,
    records.length,
  );
  board.app.unmount();
  const footer = await mount("SiteFooter");
  compliantCatalogAnchors(footer);
  footer.app.unmount();
  console.log(
    `PASS: ${filterCases.length} attributed catalog filters; ${catalogCategories.length} illustrated category cards and exact campaigns; computed three-card summary with restored memory-only inputs; removed homepage modules/copy with no hidden replacement; hero /archive link and retained reading/scope/community/FAQ; search/date/status boundaries; complete standalone Vue finder/combined search/empty/reset/scoped isolation; revision panel existence/expand/collapse/evidence and memory-only diff fixture; ${records.length} dossiers; detailed status board and footer links.`,
  );
} finally {
  await cleanup();
}
