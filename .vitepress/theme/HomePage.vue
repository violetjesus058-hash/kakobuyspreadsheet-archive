<script setup>
import { records, types, faq, discord } from "./site-data.js";
import { archiveStats, dateLabel } from "./logic.mjs";
import ArchiveFinder from "./ArchiveFinder.vue";
import StatusBoard from "./StatusBoard.vue";
import CatalogCategories from "./CatalogCategories.vue";
import CatalogLink from "./CatalogLink.vue";
import RevisionLog from "./RevisionLog.vue";
const stats = archiveStats(records);
const readingSteps = [
  {
    title: "Keep the original product link",
    text: "A catalog card is a starting point. Keep the original seller URL and selected variant so you can compare the listing, size chart and agent order—not just a shared screenshot.",
    cue: "Source URL → selected variant → size chart",
  },
  {
    title: "Read QC in the right context",
    text: "Reference quality-control photos can show another buyer’s sample. For your own order, inspect the warehouse photos for measurements, color and visible defects before deciding whether to ship.",
    cue: "Reference images ≠ your order QC",
  },
  {
    title: "Plan for both payment stages",
    text: "Buying into a domestic warehouse and shipping internationally are normally separate stages. Review current fees, packed weight, parcel dimensions and return conditions with the provider before committing.",
    cue: "Item costs + international delivery costs",
  },
];
</script>

<template>
  <section class="hero" aria-labelledby="home-title">
    <p class="hero-kicker">
      <span aria-hidden="true"></span>INDEPENDENT DISCOVERY. SOURCES IN VIEW.
    </p>
    <h1 id="home-title">
      <span class="brand-gradient">Kakobuy</span> Spreadsheet<br />Archive
    </h1>
    <p class="hero-intro">Find your category. Keep the context.</p>
    <p class="hero-description">
      A simpler way into the Kakobuy catalog, with original-source notes for the
      resources you encounter along the way.
    </p>
    <div class="hero-actions">
      <CatalogLink campaign="hero"
        >Browse Kakobuy catalog <span aria-hidden="true">↗</span></CatalogLink
      >
      <a href="#accessions" class="button button-outline"
        >Explore source records <span aria-hidden="true">↓</span></a
      >
    </div>
    <p class="hero-footnote">
      Independent navigation, not a store or official Kakobuy service.
    </p>
  </section>

  <StatusBoard summary />
  <CatalogCategories />

  <section class="reading-section" aria-labelledby="reading-title">
    <div class="section-heading centered-heading">
      <div>
        <p class="eyebrow">A MORE USEFUL NEXT STEP</p>
        <h2 id="reading-title">A find is only the beginning.</h2>
      </div>
      <p>Three checks to make before a saved link becomes an order.</p>
    </div>
    <div class="reading-grid">
      <article
        v-for="(step, index) in readingSteps"
        :key="step.title"
        class="reading-card"
      >
        <span class="reading-number" aria-hidden="true">{{
          String(index + 1).padStart(2, "0")
        }}</span>
        <h3>{{ step.title }}</h3>
        <p>{{ step.text }}</p>
        <span class="reading-cue">{{ step.cue }}</span>
      </article>
    </div>
    <a href="/methodology" class="citation-link reading-method"
      >How we separate observation from claims
      <span aria-hidden="true">→</span></a
    >
  </section>

  <section
    id="accessions"
    class="accessions-section"
    aria-labelledby="accessions-title"
  >
    <div class="section-heading">
      <div>
        <p class="eyebrow">THE SOURCE LIBRARY</p>
        <h2 id="accessions-title">Less guesswork about the source.</h2>
      </div>
      <p>
        Search local source records by ID, publisher or keyword. These are
        resource dossiers—not product search results.
      </p>
    </div>
    <ArchiveFinder compact />
    <div class="type-index">
      <span class="eyebrow">BROWSE SOURCE FORMATS</span>
      <a v-for="type in types" :key="type.key" :href="'/types/' + type.slug"
        >{{ type.label
        }}<span class="mono">{{
          records.filter((r) => r.type === type.key).length
        }}</span></a
      >
    </div>
  </section>

  <section class="editorial-section" aria-labelledby="editorial-title">
    <div class="editorial-copy">
      <p class="eyebrow">WHAT MAKES THIS AN ARCHIVE?</p>
      <h2 id="editorial-title">The notes matter<br />as much as the link.</h2>
      <p>
        A resource may call itself a spreadsheet while actually being a catalog
        or a page of category links. We record the format we could inspect, the
        source we read and the questions still open.
      </p>
      <p>
        The current collection contains {{ stats.total }} dossiers. Direct
        master sheets, batch logs and original community curations remain
        coverage gaps—not invitations to invent a record.
      </p>
      <a href="/about" class="citation-link"
        >Why this index exists <span aria-hidden="true">→</span></a
      >
    </div>
    <div class="editorial-panel">
      <p class="eyebrow">IN EVERY SOURCE DOSSIER</p>
      <dl class="field-guide">
        <div>
          <dt>Provenance</dt>
          <dd>Where the resource came from.</dd>
        </div>
        <div>
          <dt>Inclusion Rationale</dt>
          <dd>Why it belongs in this collection.</dd>
        </div>
        <div>
          <dt>Audit Scope</dt>
          <dd>What was—and was not—checked.</dd>
        </div>
        <div>
          <dt>Curator Note</dt>
          <dd>How to read it without overreaching.</dd>
        </div>
      </dl>
      <a href="/records/arch-2026-001" class="citation-link"
        >Read a complete source dossier <span aria-hidden="true">→</span></a
      >
    </div>
  </section>

  <section class="scope-banner" aria-labelledby="scope-title">
    <div>
      <p class="eyebrow">DATED NOTES, NOT A QUALITY SEAL</p>
      <h2 id="scope-title">A checked source is not a checked inventory.</h2>
      <p>
        Last source check: <strong>{{ dateLabel(stats.lastCheck) }}</strong
        >. {{ stats.sampled }} product links sampled. No item-link availability
        rate is claimed.
      </p>
    </div>
    <a href="/status" class="button button-outline"
      >See check scope <span aria-hidden="true">→</span></a
    >
  </section>

  <section class="recent-section" aria-labelledby="recent-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">ACTUAL ACCESSION NOTES</p>
        <h2 id="recent-title">What was added, and why.</h2>
      </div>
      <a href="/changelog" class="citation-link"
        >All revision notes <span aria-hidden="true">→</span></a
      >
    </div>
    <RevisionLog :limit="3" />
    <p class="small-note">
      These are first local accessions. No earlier source versions, product
      migrations or continuous monitoring are implied.
    </p>
  </section>

  <section class="community-section" aria-labelledby="community-title">
    <div>
      <p class="eyebrow">KEEP THE CONTEXT USEFUL</p>
      <h2 id="community-title">Have a source we should read?</h2>
      <p>
        Share a public original URL or flag a changed link. The same community
        also hosts product-finding and after-sales discussion—not official agent
        order support.
      </p>
    </div>
    <div class="community-actions">
      <a
        :href="discord"
        target="_blank"
        rel="noopener noreferrer"
        class="button button-clay"
        >Submit a source / report a dead link
        <span aria-hidden="true">↗</span></a
      ><a href="/submit-source" class="citation-link"
        >What to include—and what to keep private
        <span aria-hidden="true">→</span></a
      >
    </div>
  </section>

  <section class="faq-section" aria-labelledby="faq-title">
    <div class="faq-heading">
      <p class="eyebrow">READ BEFORE YOU RELY</p>
      <h2 id="faq-title">A little clarity<br />before you click.</h2>
      <p>
        The difference between a catalog, a source record and your own order.
      </p>
      <CatalogLink inline campaign="faq"
        >Open the external Kakobuy catalog
        <span aria-hidden="true">↗</span></CatalogLink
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
