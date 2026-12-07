import assert from "node:assert/strict";
import { nextTick } from "vue";
import {
  records,
  types,
  statuses,
  footerCategories,
  footerBrands,
  faq,
  discord,
} from "../.vitepress/theme/site-data.js";
import { catalogCategories } from "../.vitepress/theme/catalog-data.js";
import {
  browseLinks,
  helpLinks,
  headerMenuGroups,
} from "../.vitepress/theme/navigation-data.js";
import {
  catalog,
  filterRecords,
  archiveStats,
  dateLabel,
  allRevisions,
  validChanges,
  productRel,
  communityRel,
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
// This helper reads parsed text (excluding structural comments), not CSS visibility.
// Responsive trigger labels must be checked separately, never concatenated.
const normalizedText = (node) => text(node).replace(/\s+/g, " ").trim();
const withClass = (node, name) => find(node, (n) => hasClass(n, name));
const removedStatusClasses = [
  "status-board",
  "status-detailed",
  "stats-strip",
  "status-caption",
  "scope-notice",
  "audit-ledger",
  "status-legend",
];
function assertNoRemovedRoutes(view) {
  for (const anchor of find(view.root, (n) => n.type === "a")) {
    const url = new URL(
      anchor.props.href,
      "https://kakobuyspreadsheet-archive.com",
    );
    if (url.origin === "https://kakobuyspreadsheet-archive.com")
      assert.ok(
        !["/archive", "/status"].includes(
          decodeURIComponent(url.pathname)
            .replace(/\/+$/, "")
            .replace(/\.html$/, ""),
        ),
        "Removed internal route: " + anchor.props.href,
      );
  }
  for (const removedCopy of [
    "Kakobuy Spreadsheet Archive — Browse Source Dossiers",
    "Source Check Status | Kakobuy Spreadsheet Archive",
    "Source accessions",
    "Source check status",
    "What has actually been checked?",
    "Interpret the date as an observation",
    "MEASUREMENT BOUNDARY",
    "A readable source is not a verified inventory.",
    "No automated or continuous monitoring runs here.",
    "availability rate: not measured",
  ])
    assert.ok(
      !normalizedText(view.root)
        .toLowerCase()
        .includes(removedCopy.toLowerCase()),
      removedCopy,
    );
  for (const name of removedStatusClasses)
    assert.equal(
      withClass(view.root, name).length,
      0,
      "Removed status layout: " + name,
    );
}
function assertBreadcrumbs(view, currentLabel) {
  const breadcrumbs = withClass(view.root, "breadcrumbs");
  assert.equal(breadcrumbs.length, 1);
  assert.deepEqual(
    find(breadcrumbs[0], (n) => n.type === "a").map((n) => n.props.href),
    ["/"],
  );
  assert.equal(
    normalizedText(breadcrumbs[0]),
    "Archive home / " + currentLabel,
  );
}
const expectedBrowseLinks = [
  { label: "Master sheets", href: "/types/master-sheets" },
  { label: "Category indexes", href: "/types/category-indexes" },
  { label: "Batch logs", href: "/types/batch-logs" },
  { label: "Community curations", href: "/types/community-curations" },
];
const expectedHelpLinks = [
  { label: "Methodology", href: "/methodology" },
  { label: "Changelog", href: "/changelog" },
  { label: "Submit a source", href: "/submit-source" },
];
assert.deepEqual(browseLinks, expectedBrowseLinks);
assert.deepEqual(helpLinks, expectedHelpLinks);
assert.equal(footerCategories.length, 10);
assert.equal(new Set(footerCategories.map((item) => item.value)).size, 10);
assert.equal(communityRel, "noopener noreferrer");
const expectedHeaderGroups = [
  {
    key: "categories",
    label: "Explore categories",
    shortLabel: "Categories",
    links: footerCategories.map((item) => ({
      label: item.label,
      href: catalog({ category: item.value }, "nav_category"),
      target: "_blank",
      rel: productRel,
    })),
  },
  {
    key: "archive",
    label: "Browse the archive",
    shortLabel: "Archive",
    links: expectedBrowseLinks,
  },
  {
    key: "help",
    label: "Help & contribute",
    shortLabel: "Help",
    links: [
      ...expectedHelpLinks,
      {
        label: "Submit a source / report a dead link",
        href: discord,
        target: "_blank",
        rel: communityRel,
      },
    ],
  },
];
assert.deepEqual(headerMenuGroups, expectedHeaderGroups);
assert.equal(headerMenuGroups[1].links, browseLinks, "Shared browse array");
const navigationLabel = (node) =>
  normalizedText(node).replace(/\s*[⌄↗](?:\s*\(external, new tab\))?\s*$/, "");
function assertNavigationLinks(container, expected) {
  const anchors = find(container, (node) => node.type === "a");
  assert.equal(anchors.length, expected.length);
  for (const [index, item] of expected.entries()) {
    const anchor = anchors[index];
    assert.equal(navigationLabel(anchor), item.label);
    assert.equal(anchor.props.href, item.href);
    assert.equal(anchor.props.target, item.target);
    assert.equal(anchor.props.rel, item.rel);
  }
  return anchors;
}
const headerTrigger = (view, key) =>
  find(view.root, (node) => node.props.id === "header-trigger-" + key)[0];
const headerPanel = (view, key) =>
  find(view.root, (node) => node.props.id === "header-panel-" + key)[0];
function assertHeaderState(view, openKey = null) {
  assert.equal(withClass(view.root, "header-menu-groups").length, 1);
  assert.equal(withClass(view.root, "header-menu-group").length, 3);
  assert.equal(withClass(view.root, "header-menu-trigger").length, 3);
  assert.equal(withClass(view.root, "header-menu-panel").length, 3);
  for (const group of expectedHeaderGroups) {
    const trigger = headerTrigger(view, group.key);
    const panel = headerPanel(view, group.key);
    assert.ok(trigger, "Trigger ID exists: " + group.key);
    assert.ok(panel, "Controlled panel ID exists: " + group.key);
    assert.equal(trigger.type, "button");
    assert.equal(trigger.props.type, "button");
    assert.equal(trigger.props["aria-label"], group.label);
    const fullLabels = withClass(trigger, "header-menu-label-full");
    const shortLabels = withClass(trigger, "header-menu-label-short");
    const chevrons = withClass(trigger, "header-menu-chevron");
    assert.equal(fullLabels.length, 1);
    assert.equal(shortLabels.length, 1);
    assert.equal(chevrons.length, 1);
    assert.equal(fullLabels[0].type, "span");
    assert.equal(shortLabels[0].type, "span");
    assert.equal(normalizedText(fullLabels[0]), group.label);
    assert.equal(normalizedText(shortLabels[0]), group.shortLabel);
    assert.equal(String(shortLabels[0].props["aria-hidden"]), "true");
    assert.equal(normalizedText(chevrons[0]), "⌄");
    assert.equal(String(chevrons[0].props["aria-hidden"]), "true");
    assert.equal(trigger.props["aria-controls"], panel.props.id);
    assert.equal(panel.props["aria-labelledby"], trigger.props.id);
    const isOpen = group.key === openKey;
    assert.equal(trigger.props["aria-expanded"], isOpen);
    assert.equal(panel.props.hidden, !isOpen);
    assert.equal(
      panel.style.display !== "none",
      isOpen,
      "Actual Vue v-show state",
    );
  }
}
function assertHeaderLinks(view) {
  const groups = withClass(view.root, "header-menu-group");
  for (const [index, expected] of expectedHeaderGroups.entries()) {
    const panel = headerPanel(view, expected.key);
    assert.equal(
      withClass(groups[index], "header-menu-trigger")[0],
      headerTrigger(view, expected.key),
    );
    assert.equal(withClass(groups[index], "header-menu-panel")[0], panel);
    assert.equal(find(panel, (node) => node.type === "ul").length, 1);
    assert.equal(
      find(panel, (node) => node.type === "li").length,
      expected.links.length,
    );
    const anchors = assertNavigationLinks(panel, expected.links);
    for (const anchor of anchors) {
      assert.equal(anchor.parent.type, "li");
      assert.equal(anchor.parent.parent.type, "ul");
    }
    if (expected.key === "categories") {
      for (const [categoryIndex, category] of footerCategories.entries()) {
        const anchor = anchors[categoryIndex];
        const url = new URL(anchor.props.href);
        assert.equal(
          url.origin + url.pathname,
          "https://productsite-8wf.pages.dev/",
        );
        assert.equal(url.hash, "");
        assert.deepEqual(
          [...url.searchParams],
          [
            ["view", "styles"],
            ["platform", "kakobuy"],
            ["category", category.value],
            ["utm_source", "kakobuy_archive"],
            ["utm_medium", "referral"],
            ["utm_campaign", "nav_category"],
          ],
        );
        assert.equal(anchor.props.target, "_blank");
        assert.equal(
          anchor.props.rel,
          "nofollow sponsored noopener noreferrer",
        );
      }
    }
  }
  assertNoRemovedRoutes(view);
}
async function toggleHeader(view, key) {
  const trigger = headerTrigger(view, key);
  trigger.props.onClick({ currentTarget: trigger });
  await nextTick();
}
function assertFooterNavigation(view) {
  for (const group of expectedHeaderGroups) {
    const footerKey = group.key === "archive" ? "browse" : group.key;
    const groups = find(
      view.root,
      (node) =>
        node.type === "nav" &&
        node.props["aria-labelledby"] === "archive-footer-" + footerKey,
    );
    assert.equal(groups.length, 1);
    assert.equal(
      normalizedText(find(groups[0], (node) => node.type === "h2")[0]),
      group.label,
    );
    const expected =
      group.key === "categories"
        ? group.links.map((link, index) => ({
            ...link,
            href: catalog(
              { category: footerCategories[index].value },
              "footer_category",
            ),
          }))
        : group.links;
    assertNavigationLinks(groups[0], expected);
  }
}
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
  const heading = withClass(view.root, "category-heading");
  assert.equal(heading.length, 1);
  const introduction = find(heading[0], (n) => n.type === "p").at(-1);
  assert.ok(
    normalizedText(introduction).endsWith(
      "Compare the original link and your own order QC before committing.",
    ),
  );
  assert.ok(!copy.includes("Inspect source context in the archive"));
  assertNoRemovedRoutes(view);
}
function assertSummaryCards(view) {
  const stats = archiveStats(records);
  const expected = [
    ["div", undefined, String(stats.total), "Source dossiers"],
    [
      "a",
      "#categories",
      String(catalogCategories.length),
      "Category shortcuts",
    ],
    ["div", undefined, dateLabel(stats.lastCheck), "Last source check"],
  ];
  const cards = withClass(view.root, "summary-card");
  assert.equal(cards.length, 3);
  assert.equal(withClass(view.root, "summary-board").length, 1);
  for (const [index, [tag, href, value, label]] of expected.entries()) {
    const card = cards[index];
    assert.equal(card.type, tag);
    assert.equal(card.props.href, href);
    if (href === undefined) {
      assert.equal(Object.hasOwn(card.props, "href"), false);
      assert.equal(find(card, (n) => n.type === "a").length, 0);
    }
    const values = withClass(card, "summary-value");
    const labels = withClass(card, "summary-label");
    assert.equal(values.length, 1);
    assert.equal(labels.length, 1);
    assert.equal(normalizedText(values[0]), value);
    assert.equal(normalizedText(labels[0]), label);
  }
  assertNoRemovedRoutes(view);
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
const originalDocument = globalThis.document;
const pointerListeners = new Set();
const pointerDocument = {
  addEventListener(type, listener) {
    if (type === "pointerdown") pointerListeners.add(listener);
  },
  removeEventListener(type, listener) {
    if (type === "pointerdown") pointerListeners.delete(listener);
  },
};
const pointerDown = (target) => {
  for (const listener of pointerListeners) listener({ target });
};
function headerMenuRoot(view) {
  const root = withClass(view.root, "header-menu-groups")[0];
  // Supply only DOM containment for event-boundary tests, not layout or CSS.
  root.contains = (target) => find(root, (node) => node === target).length > 0;
  return root;
}
try {
  globalThis.document = pointerDocument;
  let navigations = 0;
  const header = await mount("HeaderNavigation", {
    onNavigate: () => navigations++,
  });
  assertHeaderState(header);
  assertHeaderLinks(header);
  for (const group of expectedHeaderGroups) {
    await toggleHeader(header, group.key);
    assertHeaderState(header, group.key);
    await toggleHeader(header, group.key);
    assertHeaderState(header);
  }
  // Switching groups keeps exactly one panel open, not independent disclosures.
  for (const group of expectedHeaderGroups) {
    await toggleHeader(header, group.key);
    assertHeaderState(header, group.key);
  }
  const menuRoot = headerMenuRoot(header);
  assert.equal(
    pointerListeners.size,
    1,
    "One outside-pointer listener per header",
  );
  menuRoot.props.onKeydown({ key: "Enter" });
  await nextTick();
  assertHeaderState(header, "help");
  menuRoot.props.onKeydown({ key: "Escape" });
  await nextTick();
  assertHeaderState(header);
  assert.equal(
    headerTrigger(header, "help").focused,
    true,
    "Escape restores the last trigger's focus",
  );
  assert.notEqual(headerTrigger(header, "categories").focused, true);
  assert.notEqual(headerTrigger(header, "archive").focused, true);
  assert.equal(navigations, 0, "Menu controls must not emit navigation");
  // Exercise selection of every internal and external destination, while open.
  for (const group of expectedHeaderGroups) {
    const anchors = find(
      headerPanel(header, group.key),
      (node) => node.type === "a",
    );
    for (const anchor of anchors) {
      await toggleHeader(header, group.key);
      assertHeaderState(header, group.key);
      const before = navigations;
      anchor.props.onClick();
      await nextTick();
      assertHeaderState(header);
      assert.equal(
        navigations,
        before + 1,
        "Each selected link emits navigate once",
      );
    }
  }
  assert.equal(
    navigations,
    expectedHeaderGroups.reduce(
      (total, group) => total + group.links.length,
      0,
    ),
  );
  await toggleHeader(header, "categories");
  menuRoot.props.onFocusout({
    relatedTarget: headerTrigger(header, "archive"),
  });
  await nextTick();
  assertHeaderState(header, "categories");
  menuRoot.props.onFocusout({ relatedTarget: null });
  await nextTick();
  assertHeaderState(header);

  await toggleHeader(header, "archive");
  pointerDown(headerTrigger(header, "archive"));
  await nextTick();
  assertHeaderState(header, "archive");
  pointerDown({});
  await nextTick();
  assertHeaderState(header);

  // The existing harness exposes reactive route props through the Vue app.
  await toggleHeader(header, "categories");
  header.app._instance.props.currentPath = "/methodology";
  await nextTick();
  assertHeaderState(header);
  const currentLinks = find(
    header.root,
    (node) => node.type === "a" && node.props["aria-current"] === "page",
  );
  assert.equal(currentLinks.length, 1);
  assert.equal(currentLinks[0].props.href, "/methodology");

  const otherHeader = await mount("HeaderNavigation");
  headerMenuRoot(otherHeader);
  assert.equal(pointerListeners.size, 2);
  assertHeaderState(otherHeader);
  await toggleHeader(header, "categories");
  await toggleHeader(otherHeader, "help");
  assertHeaderState(header, "categories");
  assertHeaderState(otherHeader, "help");
  await toggleHeader(header, "categories");
  assertHeaderState(header);
  assertHeaderState(otherHeader, "help");
  otherHeader.app.unmount();
  assert.equal(pointerListeners.size, 1);
  header.app.unmount();
  assert.equal(
    pointerListeners.size,
    0,
    "Unmount removes outside-pointer listeners",
  );
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;

  const categories = await mount("CatalogCategories");
  assertCategoryCards(categories);
  compliantCatalogAnchors(categories);
  categories.app.unmount();

  const summary = await mount("StatusBoard");
  assertSummaryCards(summary);
  assert.equal(
    find(summary.root, (n) => ["article", "dl", "h2"].includes(n.type)).length,
    0,
  );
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
    fixtureSummary = await mount("StatusBoard");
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
  assert.equal(sourceLinks.length, 0);
  assert.ok(!homeCopy.includes("Explore source records"));
  const heroLinks = find(heroes[0], (n) => n.type === "a");
  assert.equal(heroLinks.length, 1);
  assert.match(normalizedText(heroLinks[0]), /Browse Kakobuy catalog/);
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
    find(scope[0], (n) => n.type === "a" && n.props.href === "/methodology")
      .length,
    1,
  );
  assert.equal(find(scope[0], (n) => n.type === "a").length, 1);
  assert.equal(
    normalizedText(find(scope[0], (n) => n.type === "a")[0]),
    "See check scope →",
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
  assertNoRemovedRoutes(home);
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

  for (const type of types) {
    const typePage = await mount("TypePage", { typeKey: type.key });
    const expectedRecords = records.filter(
      (record) => record.type === type.key,
    );
    assertBreadcrumbs(typePage, type.label);
    assertNoRemovedRoutes(typePage);
    assert.equal(withClass(typePage.root, "archive-finder").length, 1);
    assert.equal(inputs(typePage).length, 1);
    assert.equal(selects(typePage).length, 2);
    assert.deepEqual(
      selects(typePage)[0].options.map((option) => option.value),
      ["all", ...types.map((item) => item.key)],
    );
    assert.deepEqual(
      selects(typePage)[1].options.map((option) => option.value),
      ["all", ...statuses.map((status) => status.key)],
    );
    assert.equal(
      selects(typePage)[0].options[selects(typePage)[0].selectedIndex].value,
      type.key,
    );
    assert.equal(selects(typePage)[1].selectedIndex, 0);
    assert.equal(rows(typePage).length, expectedRecords.length);
    if (type.slug === "catalog-viewers") assert.equal(rows(typePage).length, 3);
    for (const [index, record] of expectedRecords.entries())
      assert.equal(
        find(
          rows(typePage)[index],
          (n) =>
            n.type === "a" &&
            n.props.href === recordPath(record) &&
            normalizedText(n) === record.id,
        ).length,
        1,
      );
    setInput(
      inputs(typePage)[0],
      expectedRecords[0]?.id || "NO-TYPE-RECORD-FIXTURE",
    );
    await nextTick();
    assert.equal(rows(typePage).length, expectedRecords.length ? 1 : 0);
    buttons(typePage, (n) =>
      text(n).includes("Reset filters"),
    )[0].props.onClick();
    await nextTick();
    assert.equal(inputs(typePage)[0].value, "");
    assert.equal(rows(typePage).length, expectedRecords.length);
    choose(selects(typePage)[0], "all");
    await nextTick();
    assert.equal(rows(typePage).length, records.length);
    buttons(typePage, (n) =>
      text(n).includes("Reset filters"),
    )[0].props.onClick();
    await nextTick();
    assert.equal(rows(typePage).length, expectedRecords.length);
    assert.equal(
      selects(typePage)[0].options[selects(typePage)[0].selectedIndex].value,
      type.key,
    );
    typePage.app.unmount();
  }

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
    assertBreadcrumbs(dossier, record.id);
    assertNoRemovedRoutes(dossier);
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
  const missingDossier = await mount("RecordDossier", {
    recordId: "UNKNOWN-TEST-ID",
  });
  assertNoRemovedRoutes(missingDossier);
  const recovery = find(missingDossier.root, (n) => n.type === "a");
  assert.equal(recovery.length, 1);
  assert.equal(recovery[0].props.href, "/");
  assert.equal(normalizedText(recovery[0]), "Return to the homepage →");
  missingDossier.app.unmount();
  const footer = await mount("SiteFooter");
  compliantCatalogAnchors(footer);
  assertNoRemovedRoutes(footer);
  assertFooterNavigation(footer);
  const footerLinks = find(footer.root, (n) => n.type === "a");
  for (const label of ["Complete archive", "Source status"])
    assert.equal(
      footerLinks.filter((anchor) => normalizedText(anchor) === label).length,
      0,
    );
  for (const href of [
    "/types/master-sheets",
    "/types/category-indexes",
    "/types/batch-logs",
    "/types/community-curations",
    "/methodology",
    "/changelog",
    "/submit-source",
    "/about",
    "/privacy-policy",
  ])
    assert.equal(
      footerLinks.filter((anchor) => anchor.props.href === href).length,
      1,
      href,
    );
  const footerDisclosures = withClass(
    footer.root,
    "archive-footer__disclosures",
  );
  assert.equal(footerDisclosures.length, 1);
  assert.equal(find(footerDisclosures[0], (n) => n.type === "p").length, 2);
  assert.match(
    normalizedText(footerDisclosures[0]),
    /Source-level checks are not product guarantees/,
  );
  assert.match(
    normalizedText(footer.root),
    /Submit a source \/ report a dead link/,
  );
  footer.app.unmount();
  console.log(
    "PASS header: three exact accessible full labels and separate phone labels; all ten attributed category filters; shared browse/help/Discord footer links; valid ARIA IDs, initially hidden panels, open/close/exclusive switching, Escape focus return, all-link close/navigate, inside/outside focus and pointer boundaries, route prop reset, independent Vue instances and listener cleanup.",
  );
  console.log(
    `PASS: ${filterCases.length} attributed catalog filters; ${catalogCategories.length} illustrated category cards and exact campaigns; default three-card summary with nonlinked dossier/date cards and restored memory-only inputs; removed detailed status layout/ledger, routes and homepage modules/copy; secondary hero CTA absent and methodology scope CTA retained; reading/community/FAQ; search/date/status boundaries; complete standalone Vue finder/combined search/empty/reset/scoped isolation; ${types.length} real type-page finders retain original state and home/current breadcrumbs; revision panel existence/expand/collapse/evidence and memory-only diff fixture; ${records.length} dossiers with home/current breadcrumbs; unknown dossier returns home; retained footer links/disclosures.`,
  );
} finally {
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
  await cleanup();
}
