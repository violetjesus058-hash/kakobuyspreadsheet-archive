<script setup>
import { records, statuses } from "./site-data.js";
import { archiveStats, dateLabel, recordPath } from "./logic.mjs";
import StatusStamp from "./StatusStamp.vue";
const props = defineProps({ detailed: Boolean });
const stats = archiveStats(records);
</script>
<template>
  <section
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
