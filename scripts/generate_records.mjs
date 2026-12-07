import { writeFile, mkdir, readdir, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { records, types } from "../.vitepress/theme/site-data.js";
const root = fileURLToPath(new URL("../", import.meta.url));
const quote = (value) => JSON.stringify(value);
const routes = [
  { path: "/", title: "Kakobuy Spreadsheet Archive" },
  { path: "/archive", title: "Source accessions" },
  { path: "/methodology", title: "Inclusion and audit method" },
  { path: "/status", title: "Source check status" },
  { path: "/changelog", title: "Accession and revision notes" },
  { path: "/submit-source", title: "Submit a source or report a link" },
  { path: "/about", title: "About the archive" },
  { path: "/privacy-policy", title: "Privacy policy" },
];
await mkdir(path.join(root, "records"), { recursive: true });
await mkdir(path.join(root, "types"), { recursive: true });
const expected = new Set(records.map((r) => r.slug + ".md"));
for (const file of await readdir(path.join(root, "records"))) {
  if (/^arch-\d{4}-\d{3}\.md$/.test(file) && !expected.has(file))
    await unlink(path.join(root, "records", file));
}
for (const record of records) {
  if (
    !/^ARCH-\d{4}-\d{3}$/.test(record.id) ||
    record.slug !== record.id.toLowerCase()
  )
    throw new Error("Invalid accession: " + record.id);
  if (!["https:", "http:"].includes(new URL(record.sourceUrl).protocol))
    throw new Error("Invalid source URL");
  const title = record.id + ": " + record.title;
  const description =
    record.summary + " Read provenance, check scope and curator notes.";
  await writeFile(
    path.join(root, "records", record.slug + ".md"),
    `---\ntitle: ${quote(title)}\ndescription: ${quote(description)}\nbreadcrumb: ${quote(record.id)}\nrecord: true\n---\n\n<RecordDossier record-id="${record.id}" />\n`,
  );
  routes.push({ path: "/records/" + record.slug, title: record.title });
}
for (const type of types) {
  const title = "Kakobuy " + type.label + " — Sources & Inclusion Notes";
  const description =
    "How " +
    type.label.toLowerCase() +
    " enter the Kakobuy Spreadsheet Archive: source requirements, provenance, current coverage and accession dossiers.";
  await writeFile(
    path.join(root, "types", type.slug + ".md"),
    `---\ntitle: ${quote(title)}\ndescription: ${quote(description)}\nbreadcrumb: ${quote(type.label)}\ntypePage: true\n---\n\n<TypePage type-key="${type.key}" />\n`,
  );
  routes.push({ path: "/types/" + type.slug, title: type.label });
}
await writeFile(
  path.join(root, "public/manus-routes.json"),
  JSON.stringify({ routes }, null, 2) + "\n",
);
await writeFile(
  path.join(root, "public/robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: https://kakobuyspreadsheet-archive.com/sitemap.xml\n",
);
await writeFile(
  path.join(root, "public/_redirects"),
  "/index.html / 301\n" +
    routes
      .filter((r) => r.path !== "/")
      .map((r) => r.path + "/ " + r.path + " 301")
      .join("\n") +
    "\n",
);
console.log(
  `Generated ${records.length} dossiers, ${types.length} format finding aids; ${routes.length} routes.`,
);
