import { defineConfig } from "vitepress";
import { siteName, domain, faq } from "./theme/site-data.js";
const description =
  "An independent Kakobuy category guide and source archive with original links, practical QC context, dated source checks and editorial resource dossiers.";
const routePath = (relative) =>
  relative === "index.md"
    ? "/"
    : "/" + relative.replace(/(?:\/index)?\.md$/, "").replace(/\/$/, "");
export default defineConfig({
  title: "Kakobuy Spreadsheet Archive — Source Index 2026",
  titleTemplate: false,
  description,
  lang: "en",
  cleanUrls: true,
  lastUpdated: false,
  appearance: false,
  srcExclude: [
    "README.md",
    "plan.md",
    "TODO.md",
    "DEVELOPMENT-CONSTRAINTS.md",
    "scripts/**",
  ],
  head: [
    ["link", { rel: "icon", type: "image/png", href: "/favicon.png" }],
    ["link", { rel: "apple-touch-icon", href: "/favicon.png" }],
    [
      "link",
      {
        rel: "preload",
        href: "/fonts/ibm-plex-sans.ttf",
        as: "font",
        type: "font/ttf",
        crossorigin: "",
      },
    ],
    ["meta", { name: "theme-color", content: "#FFF7F8" }],
    [
      "meta",
      {
        name: "keywords",
        content:
          "Kakobuy Spreadsheet Archive, source provenance, spreadsheet index, catalog accessions, source audit",
      },
    ],
    ["meta", { property: "og:site_name", content: siteName }],
    ["meta", { property: "og:locale", content: "en_GB" }],
    [
      "meta",
      { property: "og:image", content: domain + "/images/archive-mark.png" },
    ],
    [
      "meta",
      {
        property: "og:image:alt",
        content: "Independent Kakobuy Spreadsheet Archive index-card mark",
      },
    ],
    ["meta", { name: "twitter:card", content: "summary" }],
    [
      "meta",
      { name: "twitter:image", content: domain + "/images/archive-mark.png" },
    ],
  ],
  transformHead({ pageData, title, description: fallbackDescription }) {
    if (pageData.isNotFound || pageData.relativePath === "404.md")
      return [["meta", { name: "robots", content: "noindex, follow" }]];
    const path = routePath(pageData.relativePath),
      url = domain + path;
    const desc =
      pageData.frontmatter.description || fallbackDescription || description;
    const head = [
      ["link", { rel: "canonical", href: url }],
      [
        "meta",
        { property: "og:type", content: path === "/" ? "website" : "article" },
      ],
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: desc }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { name: "twitter:title", content: title }],
      ["meta", { name: "twitter:description", content: desc }],
    ];
    if (path === "/") {
      head.push([
        "meta",
        {
          name: "google-site-verification",
          content: "S41krA66FJtpTTS42m5-aWxuN69MKYBp7R0sWuZBWg4",
        },
      ]);
    }
    let schema;
    if (path === "/")
      schema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      };
    else {
      const crumbs = [{ name: siteName, url: domain + "/" }];
      crumbs.push({
        name: pageData.frontmatter.breadcrumb || pageData.title,
        url,
      });
      schema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: entry.name,
          item: entry.url,
        })),
      };
    }
    head.push([
      "script",
      { type: "application/ld+json" },
      JSON.stringify(schema).replace(/</g, "\\u003c"),
    ]);
    return head;
  },
  transformHtml(html, id) {
    if (!id.endsWith("404.html")) return html;
    return html.replace(
      "</body>",
      '<noscript><main class="shell not-found"><p class="eyebrow">404 / NO ACCESSION AT THIS ADDRESS</p><h1>This shelf is empty.</h1><p>The page does not exist. Return home to browse categories and reading guidance.</p><a href="/">Return to the homepage →</a></main></noscript></body>',
    );
  },
  sitemap: { hostname: domain },
  markdown: { externalLinks: { target: "_blank", rel: "noopener noreferrer" } },
  vite: {
    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
      allowedHosts: true,
    },
  },
});
