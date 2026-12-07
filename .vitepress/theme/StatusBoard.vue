<script setup>
import { records, statuses } from "./site-data.js";
import { archiveStats, dateLabel, recordPath } from "./logic.mjs";
import StatusStamp from "./StatusStamp.vue";
import { catalogCategories } from "./catalog-data.js";
const props = defineProps({ detailed: Boolean, summary: Boolean });
const stats = archiveStats(records);
</script>
<template>
  <section
    v-if="props.summary"
    class="summary-board"
    aria-label="Archive and catalog summary"
  >
    <a href="/archive" class="summary-card"
      ><span class="summary-icon" aria-hidden="true">⌕</span
      ><span class="summary-value">{{ stats.total }}</span
      ><span class="summary-label">Source dossiers</span
      ><span class="summary-note">Original links. Editorial context.</span></a
    >
    <a href="#categories" class="summary-card"
      ><span class="summary-icon" aria-hidden="true">↗</span
      ><span class="summary-value">{{ catalogCategories.length }}</span
      ><span class="summary-label">Category shortcuts</span
      ><span class="summary-note">A separate external catalog.</span></a
    >
    <a href="/status" class="summary-card"
      ><span class="summary-icon" aria-hidden="true">◷</span
      ><span class="summary-value summary-date">{{
        dateLabel(stats.lastCheck)
      }}</span
      ><span class="summary-label">Last source check</span
      ><span class="summary-note"
        >Page-level scope, not item verification.</span
      ></a
    >
  </section>
  <section
    v-else
    :class="['status-board', { 'status-detailed': detailed }]"
    aria-label="Actual archive statistics"
  >
    <dl class="stats-strip">
      <div>
        <dt>ARCHIVED RECORDS</dt>
        <dd>{{ String(stats.total).padStart(2, "0") }}</dd>
      </div>
      <div>
        <dt>SOURCE CHECKED</dt>
        <dd>{{ String(stats.checked).padStart(2, "0") }}</dd>
      </div>
      <div>
        <dt>UNVERIFIED</dt>
        <dd>{{ String(stats.unverified).padStart(2, "0") }}</dd>
      </div>
      <div>
        <dt>SUPERSEDED / DEAD</dt>
        <dd>{{ String(stats.superseded + stats.dead).padStart(2, "0") }}</dd>
      </div>
    </dl>
    <div class="status-caption">
      <p>
        Last source check
        <span class="mono">{{ dateLabel(stats.lastCheck) }}</span>
      </p>
      <p>
        <strong>{{ stats.sampled }} product links sampled.</strong> No item-link
        availability rate is claimed.
      </p>
    </div>
    <template v-if="props.detailed">
      <div class="scope-notice">
        <span class="mono">MEASUREMENT BOUNDARY</span>
        <h2>A readable source is not a verified inventory.</h2>
        <p>
          The counters describe this archive’s {{ stats.total }} source records.
          “Source checked” means the cited page was read, not that every row or
          external product works. Product-link availability is
          <strong>not measured</strong>; a percentage would have no audited
          denominator.
        </p>
        <p>
          Superseded: {{ stats.superseded }}. Dead: {{ stats.dead }}. These
          remain zero unless there is evidence for those specific states. No
          automated or continuous monitoring runs here.
        </p>
      </div>
      <div class="audit-ledger">
        <article v-for="record in records" :key="record.id">
          <div>
            <a :href="recordPath(record)" class="mono">{{ record.id }}</a>
            <h3>
              <a :href="recordPath(record)">{{ record.title }}</a>
            </h3>
          </div>
          <div>
            <StatusStamp :status="record.status" :date="record.checkedAt" />
            <p>
              Product links sampled: {{ record.productLinksTested }} ·
              availability rate: not measured
            </p>
          </div>
        </article>
      </div>
      <div class="status-legend">
        <article v-for="entry in statuses" :key="entry.key">
          <StatusStamp :status="entry.key" />
          <p>{{ entry.meaning }}</p>
        </article>
      </div>
    </template>
  </section>
</template>
