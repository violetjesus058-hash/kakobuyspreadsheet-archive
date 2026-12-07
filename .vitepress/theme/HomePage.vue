<script setup>
import { records, types, faq } from "./site-data.js";
import { dateLabel } from "./logic.mjs";
import ArchiveFinder from "./ArchiveFinder.vue";
import StatusBoard from "./StatusBoard.vue";
import StatusStamp from "./StatusStamp.vue";
import CatalogLink from "./CatalogLink.vue";
import RevisionLog from "./RevisionLog.vue";
const featured = records[0];
</script>
<template>
  <section class="hero">
    <div class="hero-topline">
      <span>AN INDEPENDENT FINDING AID</span
      ><span>FIRST ACCESSIONS / DEC 2026</span>
    </div>
    <div class="hero-columns">
      <div class="hero-copy">
        <p class="eyebrow">SOURCES, WITH A PAPER TRAIL.</p>
        <h1>Kakobuy<br />Spreadsheet<br /><em>Archive.</em></h1>
        <p class="hero-intro">
          Not another endless list.<br />A small, traceable collection of
          sources—with their origins, check scope and unresolved questions left
          in view.
        </p>
        <div class="hero-actions">
          <a href="#accessions" class="button button-clay"
            >Search the archive <span aria-hidden="true">↓</span></a
          ><CatalogLink secondary campaign="hero"
            >Open Kakobuy catalog ↗</CatalogLink
          >
        </div>
        <p class="hero-footnote">
          Independent editorial index. No sales, orders or official agent
          support.
        </p>
      </div>
      <aside class="hero-file" aria-label="Featured real accession">
        <div class="file-back" aria-hidden="true"></div>
        <div class="file-sheet">
          <div class="file-tab">
            ACCESSION {{ featured.id.split("-").at(-1) }}
          </div>
          <div class="file-heading">
            <img
              src="/images/archive-mark.png"
              alt="Kakobuy Spreadsheet Archive independent index-card mark"
              width="44"
              height="44"
            /><span class="mono"
              >{{ featured.id }}<br />{{
                dateLabel(featured.accessioned)
              }}</span
            >
          </div>
          <p class="file-label">FROM THE CURRENT COLLECTION</p>
          <h2>{{ featured.title }}</h2>
          <p>{{ featured.summary }}</p>
          <StatusStamp :status="featured.status" />
          <dl class="file-facts">
            <div>
              <dt>FORMAT</dt>
              <dd>{{ types.find((t) => t.key === featured.type)?.label }}</dd>
            </div>
            <div>
              <dt>SOURCE</dt>
              <dd>{{ featured.publisher }} · publisher label</dd>
            </div>
            <div>
              <dt>ITEM LINKS TESTED</dt>
              <dd>
                {{ featured.productLinksTested }} /
                {{
                  featured.productLinksTested === 0 ? "not sampled" : "sampled"
                }}
              </dd>
            </div>
          </dl>
          <a :href="'/records/' + featured.slug" class="file-link"
            >Read the full dossier <span aria-hidden="true">→</span></a
          ><span class="file-imprint">A SOURCE, NOT A PROMISE.</span>
        </div>
      </aside>
    </div>
  </section>
  <StatusBoard />
  <section id="accessions" class="accessions-section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">01 / THE FINDING AID</p>
        <h2>Start with the source.</h2>
      </div>
      <p>
        Search by accession, publisher or keyword.<br />Every result opens a
        provenance-led dossier.
      </p>
    </div>
    <ArchiveFinder compact />
    <div class="type-index">
      <span class="eyebrow">BY RESOURCE FORMAT</span
      ><a v-for="type in types" :key="type.key" :href="'/types/' + type.slug"
        >{{ type.label }}
        <span class="mono">{{
          records.filter((r) => r.type === type.key).length
        }}</span></a
      >
    </div>
  </section>
  <section class="editorial-note">
    <div class="editorial-margin">
      <p class="eyebrow">02 / EDITOR’S NOTE</p>
      <span class="oversized-quote" aria-hidden="true">“</span>
    </div>
    <div class="editorial-copy">
      <h2>A title says “spreadsheet.”<br />The source may say otherwise.</h2>
      <p>
        Some resources are searchable catalogs. Others are pages of outbound
        category links. We record the format we can actually inspect—not the
        inventory size or checking promises a publisher advertises.
      </p>
      <p>
        This first collection contains {{ records.length }} source dossiers.
        Direct master sheets, batch logs and community curations remain open
        coverage gaps. We would rather leave an honest space than fill it with a
        borrowed claim.
      </p>
      <a href="/methodology" class="citation-link"
        >Read the inclusion and audit method →</a
      >
    </div>
    <aside class="four-fields">
      <span class="eyebrow">IN EVERY DOSSIER</span>
      <ol>
        <li><span>01</span> Provenance</li>
        <li><span>02</span> Inclusion Rationale</li>
        <li><span>03</span> Audit Scope</li>
        <li><span>04</span> Curator Note</li>
      </ol>
    </aside>
  </section>
  <section class="viewer-section">
    <div>
      <p class="eyebrow">A SEPARATE READING PATH</p>
      <h2>Looking for the catalog,<br />rather than its context?</h2>
      <p>
        The Kakobuy viewer opens a current external browsing interface. It is
        not a proven mirror of these independent sources. Check the selected
        product, original seller and your own order QC before relying on a
        listing.
      </p>
    </div>
    <div>
      <CatalogLink campaign="viewer_reference" /><a
        href="/records/arch-2026-001"
        class="citation-link"
        >Consult the viewer’s source record →</a
      >
    </div>
  </section>
  <section class="recent-section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">03 / ACCESSION NOTES</p>
        <h2>A record of the work.</h2>
      </div>
      <a href="/changelog">Read all notes →</a>
    </div>
    <RevisionLog :limit="3" />
    <p class="small-note">
      These are initial local accessions, not a reconstructed history. No
      earlier versions or migrated product lists are claimed.
    </p>
  </section>
  <section class="faq-section">
    <div>
      <p class="eyebrow">04 / READING THIS ARCHIVE</p>
      <h2>Before you<br />follow a link.</h2>
      <a href="/submit-source" class="citation-link"
        >Submit a source / report a link →</a
      >
    </div>
    <div class="faq-list">
      <details v-for="item in faq" :key="item.question">
        <summary>
          {{ item.question }}<span class="faq-sign" aria-hidden="true">+</span>
        </summary>
        <p>{{ item.answer }}</p>
      </details>
    </div>
  </section>
</template>
