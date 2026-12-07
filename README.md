# Kakobuy Spreadsheet Archive

An independent English-language category guide and archival source index. The site is a navigation/editorial resource, not a shop or official agent service. Five real source accessions were created on 2026-12-07; checks concern source pages, with zero product links sampled. No live-mirror, migration or product-authenticity claim is made.

## Local development

Use Node.js 22 and pnpm 10.15.1:

```sh
corepack enable
corepack prepare pnpm@10.15.1 --activate
pnpm install --frozen-lockfile
node scripts/generate_records.mjs
pnpm run dev --host 0.0.0.0 --port 3000
```

## Static build and checks

```sh
pnpm run build
pnpm run check
```

The build generator writes five accession detail routes, five explanatory resource-format routes, the route manifest, robots and clean-URL redirects from the current source model. VitePress statically renders those routes and six main pages, for 16 public routes. The former Source accessions (`/archive`) and Source check status (`/status`) pages and their content have been deleted at the user's request, not moved or replaced with empty pages. Their navigation, footer, hero and category entrances, breadcrumb parents and generated index/redirect entries are removed. The former URLs return the existing 404 with a homepage return link. Output: `.vitepress/dist`.

Cloudflare Pages project root: repository root. Build command: `corepack enable && corepack prepare pnpm@10.15.1 --activate && pnpm install --frozen-lockfile && pnpm run build`. Output directory: `.vitepress/dist`. No functions, account, database or background crawler is needed. Canonical origin: `https://kakobuyspreadsheet-archive.com`; inner page URLs have no trailing slash. Deployment/domain binding is a separate action, not implied by a passing source build.

## Source and design ownership

The source model is `.vitepress/theme/records.json`. Each accession stores original URLs, attribution limits, four editorial narrative fields, check scope, product-link sample count, unresolved claims and initial revisions. Research evidence is retained in `scripts/source-evidence/` and excluded from page generation. These notes are not copies of the publishers’ inventories.

The 2026-12-07 redesign uses a centered sans-serif landing, pale blush surfaces, coral accents and rounded white cards, informed by the user's KKSpread visual reference without copying its wording, images, registration URL, inventory totals or verification claims. Eight illustrated category cards lead to supported external catalog filters alongside original link/QC/payment-stage guidance. Following the user's preview edits, the homepage omits source search/type lists, the two-column archive explanation and recent revision cards. Following the later subpage deletions, the hero keeps its catalog CTA, the source-count and last-check summary cards are informational, and the scope button points to the existing methodology. Category illustrations are original editorial assets, not real listings or QC photographs. No new source audit is implied by these changes.

Main theme responsibilities: `CatalogCategories.vue` and `catalog-data.js` for illustrated category referrals, `ArchiveFinder.vue` for the existing type pages' local combined search/filter/reset, `RecordDossier.vue` for provenance-led detail, `StatusBoard.vue` for the three actual-data homepage summary cards only, `RevisionLog.vue` for evidence expansion on `/changelog` and dossier pages, `TypePage.vue` for format finding aids, and `logic.mjs` for pure filtering/attribution/date logic. The removed detailed status view is not rendered elsewhere. `custom.css` owns shared/inner-page styling and imports the homepage-specific `home.css`. Native FAQ disclosure panels are rendered in `HomePage.vue`. The directory footer retains its established layout and two short disclosures in a coordinated slate/coral palette.

All ProductSite anchors use the Kakobuy view and section attribution (`kakobuy_archive` / `referral`), open a new tab and carry `nofollow sponsored noopener noreferrer`. The supplied catalog is a separate destination, not a proven mirror of other records. Third-party original-source citations are distinct. Discord is community discussion, not official support or a ticket submission.

Original index-card mark: see `scripts/ASSET-SOURCES.md`. Fonts are self-hosted with SIL OFL licenses under `public/fonts/`. Share-card artwork is deferred; the existing brand mark is the summary-card image. No Search Console verification token is configured.

Internal `plan.md`, `TODO.md`, README and all scripts/evidence are excluded from rendered pages and sitemap. Automated tests cover static initial HTML, route metadata, deleted routes and indexes, source model, outbound attribution, real Vue search/filter/reset, revision expansion and boundaries. The reported responsive-header defect is additionally checked with new application renderings at the affected 800px width and a 390px phone width.

## Shared header destinations

The header adds three expandable groups matching the existing footer: Explore categories (ten supported catalog filters), Browse the archive (four remaining resource-format pages), and Help & contribute (methodology, changelog, source submission and the Discord source/dead-link entry). `navigation-data.js` shares the browse/help arrays with `SiteFooter.vue` and derives category destinations from the same category data. Header catalog links carry `nav_category` attribution and the existing new-tab/promotional-link protections. `HeaderNavigation.vue` owns one-open-group state, accessible buttons and persistent controls, selection/Escape/focus-out/outside-pointer closing, route reset and document-listener cleanup. The outer Menu/Close drawer is removed: the three groups are always visible horizontally, with single-click dropdown access. Wide screens use one header row; widths up to 1050px put the compact catalog CTA beside the mark and the navigation strip in a second normal-flow row. Phone widths up to 600px show Categories / Archive / Help with full accessible names and strip-aligned, viewport-bounded dropdowns. The original footer destinations and disclosures are unchanged, and neither deleted page is reintroduced.
