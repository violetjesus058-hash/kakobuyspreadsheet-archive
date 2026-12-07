<script setup>
import { records } from "./site-data.js";
import { archiveStats, dateLabel } from "./logic.mjs";
import { catalogCategories } from "./catalog-data.js";
const stats = archiveStats(records);
</script>
<template>
  <section class="summary-board" aria-label="Archive and catalog summary">
    <div class="summary-card">
      <span class="summary-icon" aria-hidden="true">⌕</span>
      <span class="summary-value">{{ stats.total }}</span>
      <span class="summary-label">Source dossiers</span>
      <span class="summary-note">Original links. Editorial context.</span>
    </div>
    <a href="#categories" class="summary-card">
      <span class="summary-icon" aria-hidden="true">↗</span>
      <span class="summary-value">{{ catalogCategories.length }}</span>
      <span class="summary-label">Category shortcuts</span>
      <span class="summary-note">A separate external catalog.</span>
    </a>
    <div class="summary-card">
      <span class="summary-icon" aria-hidden="true">◷</span>
      <span class="summary-value summary-date">{{
        dateLabel(stats.lastCheck)
      }}</span>
      <span class="summary-label">Last source check</span>
      <span class="summary-note">Page-level scope, not item verification.</span>
    </div>
  </section>
</template>
