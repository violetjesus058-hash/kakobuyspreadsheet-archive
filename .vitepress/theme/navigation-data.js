import { footerCategories, discord } from "./site-data.js";
import { catalog, productRel, communityRel } from "./logic.mjs";

export const browseLinks = [
  { label: "Master sheets", href: "/types/master-sheets" },
  { label: "Category indexes", href: "/types/category-indexes" },
  { label: "Batch logs", href: "/types/batch-logs" },
  { label: "Community curations", href: "/types/community-curations" },
];

export const helpLinks = [
  { label: "Methodology", href: "/methodology" },
  { label: "Changelog", href: "/changelog" },
  { label: "Submit a source", href: "/submit-source" },
];

export const headerMenuGroups = [
  {
    key: "categories",
    label: "Explore categories",
    shortLabel: "Categories",
    links: footerCategories.map((category) => ({
      label: category.label,
      href: catalog({ category: category.value }, "nav_category"),
      target: "_blank",
      rel: productRel,
    })),
  },
  {
    key: "archive",
    label: "Browse the archive",
    shortLabel: "Archive",
    links: browseLinks,
  },
  {
    key: "help",
    label: "Help & contribute",
    shortLabel: "Help",
    links: [
      ...helpLinks,
      {
        label: "Submit a source / report a dead link",
        href: discord,
        target: "_blank",
        rel: communityRel,
      },
    ],
  },
];
