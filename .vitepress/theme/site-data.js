import records from "./records.json" with { type: "json" };
export { records };
export const siteName = "Kakobuy Spreadsheet Archive";
export const domain = "https://kakobuyspreadsheet-archive.com";
export const discord = "https://discord.gg/jtc399kUQV";
export const types = [
  {
    key: "master-sheet",
    slug: "master-sheets",
    label: "Master Sheets",
    definition:
      "A directly accessible spreadsheet whose rows form the primary resource—not a website that happens to use “spreadsheet” in its title.",
    context:
      "A useful master-sheet accession identifies the original file, the visible maintainer or attribution, column meanings and the version actually inspected. An editable document can change after a check, so a dated observation is not a permanent snapshot.",
    criteria:
      "We need a defensible original file URL and enough readable content to establish its structure. A search snippet or a link to another catalog does not meet that threshold.",
    next: "No direct master sheet has been accessioned in this first collection. This is a coverage gap, not evidence that none exists. Send a public original document URL through the source-report route.",
  },
  {
    key: "category-index",
    slug: "category-indexes",
    label: "Category Indexes",
    definition:
      "A source whose main job is directing readers to organized groups of resources or product categories.",
    context:
      "An index is useful for orientation, but its landing-page author is not necessarily the maintainer of its destinations. Cross-domain links are recorded as a provenance limitation; their presence does not establish common ownership or a working product inventory.",
    criteria:
      "We read the index page and describe its observed navigation. Unless the audit scope expressly says otherwise, neither category destinations nor individual product links have been tested.",
    next: "Compare the source publisher with the destination domain before relying on a category label. The dossier explains what was visible, what left the source domain and which claims remain unverified.",
  },
  {
    key: "batch-log",
    slug: "batch-logs",
    label: "Batch & Factory Logs",
    definition:
      "A primary record that ties a specific batch, production claim or seller report to dated, inspectable evidence.",
    context:
      "Batch names can be reused, and a photograph from one buyer cannot describe every item offered under the same label. A meaningful log needs a clear author, date, item variant and evidence boundary. A seller assertion alone is not factory identification.",
    criteria:
      "We require a traceable public original and sufficient context to distinguish an observed sample from a broad quality claim. Catalog cards, affiliate rankings and generic QC galleries are not silently relabelled as factory logs.",
    next: "No batch or factory log currently meets this collection’s inclusion threshold. Submit an original public log with attribution if you want it considered; private receipts and personal order details should not be posted.",
  },
  {
    key: "community-curation",
    slug: "community-curations",
    label: "Community Curations",
    definition:
      "An identifiable original community post or collection with enough context to understand who assembled it and why.",
    context:
      "Community provenance belongs to the original discussion, not a recommendation widget, a repost or a quoted marketing total. Author handles are public attribution, not a verified identity. Comments may disagree with a list or describe a different order and should be read in context.",
    criteria:
      "A post must actually concern the claimed Kakobuy resource. A Pandabuy-specific sheet or a single item-QC question does not become Kakobuy spreadsheet curation because a related recommendation appears below it.",
    next: "The initial bounded search did not establish an eligible original discussion. No community record is published yet. A genuine public source with an identifiable original post is welcome through Submit a Source.",
  },
  {
    key: "catalog-viewer",
    slug: "catalog-viewers",
    label: "Catalog Viewers",
    definition:
      "A browser-based catalog or filtered discovery interface, recorded as a website rather than a downloadable spreadsheet.",
    context:
      "A viewer can present many products without exposing its complete dataset, revision history or original spreadsheet. Our accession records the entry URL and observed interface. It does not imply that this archive stores a copy, owns the source or can restore a previous version.",
    criteria:
      "The source page must be readable enough to establish its format and the relevant Kakobuy context. Displayed item totals, QC counts, freshness labels and affiliate claims stay with the publisher unless separately audited.",
    next: "The supplied RIVORA Kakobuy view is also this site’s external catalog destination. That referral role is disclosed. It is not a demonstrated mirror, successor or migration of the other independent sources listed here.",
  },
];
export const statuses = [
  {
    key: "source-checked",
    label: "Source checked",
    stamp: "SOURCE CHECKED",
    meaning:
      "The cited public source page was read on the recorded date. Scope and exclusions are stated in its dossier; this is not item or product-link verification.",
  },
  {
    key: "unverified",
    label: "Unverified",
    stamp: "UNVERIFIED · RAW SOURCE",
    meaning:
      "A source is recorded but has not been read sufficiently to complete a source-page check. A search result alone does not qualify as checked.",
  },
  {
    key: "superseded",
    label: "Superseded",
    stamp: "SUPERSEDED",
    meaning:
      "Evidence identifies a newer resource or version. A replacement pointer is added only when that relationship is documented, not merely because another catalog is available.",
  },
  {
    key: "dead",
    label: "Dead",
    stamp: "DEAD · EVIDENCED",
    meaning:
      "The recorded evidence supports an unavailable source. An access block, login requirement, extraction failure or a single timeout is not enough to make this claim.",
  },
];
export const faq = [
  {
    question: "What does “Source checked” actually mean?",
    answer:
      "We read the cited public source page on the stated date and recorded its identity, observed format and limitations. We did not verify every product link, price, seller, QC image or item. Each dossier states the exact scope; the initial collection has zero product links sampled.",
  },
  {
    question:
      "Why are some spreadsheet-named resources filed as catalog viewers?",
    answer:
      "We classify what was actually visible, not a marketing title. A searchable website is a catalog viewer; a page of category destinations is an index. A master-sheet accession needs a defensible original spreadsheet URL. Empty sections are kept as honest coverage gaps.",
  },
  {
    question: "Is the Kakobuy catalog viewer a mirror of these sources?",
    answer:
      "No source-to-viewer migration or item-by-item mirror mapping has been established. The catalog button opens the supplied external Kakobuy view, separately from the original-source citation. It may contain reference QC images, but those are not necessarily the photos of your own order.",
  },
  {
    question: "Can I buy or manage an order through this archive?",
    answer:
      "No. This is an independent navigation and editorial archive, not a store or official Kakobuy service. The agent normally handles purchasing into a domestic warehouse before a separate international shipping step. Check current fees, restrictions, returns and your own order QC with the responsible provider.",
  },
  {
    question: "How do I submit a source or flag a broken link?",
    answer:
      "Use the linked Discord community and include the accession ID, the public original URL and a short description of what changed. Do not post addresses, private order screenshots or payment details. The community is for source suggestions, product-finding and after-sales discussion, not official order actions or guaranteed replies.",
  },
];
export const footerCategories = [
  { label: "Shoes", value: "shoe" },
  { label: "Jackets", value: "jackets" },
  { label: "Hoodies & knits", value: "hoodies,sweaters" },
  { label: "T-shirts", value: "tees" },
  { label: "Shirts", value: "shirts" },
  { label: "Trousers", value: "pants" },
  { label: "Shorts", value: "shorts" },
  { label: "Bags", value: "bags" },
  { label: "Accessories", value: "accessories" },
  { label: "Watches", value: "watches" },
];
export const footerBrands = [
  { label: "Nike", value: "nike" },
  { label: "adidas", value: "adidas" },
  { label: "Jordan", value: "jordan" },
  { label: "New Balance", value: "new-balance" },
  { label: "The North Face", value: "the-north-face" },
  { label: "Carhartt", value: "carhartt" },
  { label: "Stone Island", value: "stone-island" },
  { label: "Corteiz", value: "corteiz" },
  { label: "Arc’teryx", value: "arc'teryx" },
  { label: "Canada Goose", value: "canada-goose" },
  { label: "Ralph Lauren", value: "ralph-lauren" },
  { label: "Lacoste", value: "lacoste" },
  { label: "Stüssy", value: "stüssy" },
  { label: "Moncler", value: "moncler" },
  { label: "Maison Margiela", value: "maison-margiela" },
  { label: "Acne Studios", value: "acne-studios" },
];
