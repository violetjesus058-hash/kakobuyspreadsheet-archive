<script setup>
import { records, faq, discord } from "./site-data.js";
import { archiveStats, dateLabel } from "./logic.mjs";
import StatusBoard from "./StatusBoard.vue";
import CatalogCategories from "./CatalogCategories.vue";
import CatalogLink from "./CatalogLink.vue";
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
      <a href="/archive" class="button button-outline"
        >Explore source records <span aria-hidden="true">→</span></a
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
