<script setup>
import { computed, ref } from "vue";
import { records, types, statuses } from "./site-data.js";
import { filterRecords, recordPath, dateLabel } from "./logic.mjs";
import StatusStamp from "./StatusStamp.vue";
const props = defineProps({
  initialType: { type: String, default: "all" },
  compact: Boolean,
});
const query = ref("");
const type = ref(props.initialType);
const status = ref("all");
const results = computed(() =>
  filterRecords(records, {
    query: query.value,
    type: type.value,
    status: status.value,
  }),
);
function reset() {
  query.value = "";
  type.value = props.initialType;
  status.value = "all";
}
const typeLabel = (key) => types.find((t) => t.key === key)?.label || key;
</script>
<template>
  <section class="archive-finder" aria-label="Archive source search">
    <div class="finder-controls">
      <label class="search-field"
        ><span class="control-label">SEARCH THE ACCESSIONS</span
        ><span class="search-input-wrap"
          ><span aria-hidden="true" class="search-symbol">⌕</span
          ><input
            v-model="query"
            type="search"
            placeholder="Accession ID, publisher or keyword…"
            autocomplete="off"
            maxlength="250"
            aria-label="Search by accession ID, publisher or keyword" /></span
      ></label>
      <label
        ><span class="control-label">RESOURCE TYPE</span
        ><select v-model="type" aria-label="Resource type">
          <option value="all">All resource types</option>
          <option v-for="item in types" :key="item.key" :value="item.key">
            {{ item.label }}
          </option>
        </select></label
      >
      <label
        ><span class="control-label">CHECK STATUS</span
        ><select v-model="status" aria-label="Check status">
          <option value="all">All statuses</option>
          <option v-for="item in statuses" :key="item.key" :value="item.key">
            {{ item.label }}
          </option>
        </select></label
      >
    </div>
    <div class="finder-meta">
      <p aria-live="polite" aria-atomic="true">
        <strong>{{ results.length }}</strong>
        {{ results.length === 1 ? "record" : "records" }} found<span
          class="finder-local"
        >
          · local archive search</span
        >
      </p>
      <button class="text-button" type="button" @click="reset">
        Reset filters ↺
      </button>
    </div>
    <div class="record-list">
      <article v-for="record in results" :key="record.id" class="record-row">
        <div class="record-accession">
          <a
            :href="recordPath(record)"
            :class="{
              'struck-id': ['superseded', 'dead'].includes(record.status),
            }"
            >{{ record.id }}</a
          ><span>{{ typeLabel(record.type) }}</span>
        </div>
        <div class="record-body">
          <h3>
            <a :href="recordPath(record)"
              >{{ record.title }} <span aria-hidden="true">↗</span></a
            >
          </h3>
          <p>{{ record.summary }}</p>
          <span class="record-author"
            >SOURCE ATTRIBUTION / {{ record.publisher }}
            <span class="attribution-note">(publisher label)</span></span
          ><a
            v-if="
              record.replacementId &&
              records.some((r) => r.id === record.replacementId)
            "
            :href="
              recordPath(records.find((r) => r.id === record.replacementId))
            "
            class="replacement"
            >Successor: {{ record.replacementId }} →</a
          >
        </div>
        <div class="record-audit">
          <StatusStamp :status="record.status" compact /><span
            class="audit-date"
            >Checked {{ dateLabel(record.checkedAt) }}</span
          ><span class="sample-note"
            >{{ record.productLinksTested }} product links sampled</span
          ><a :href="recordPath(record)" class="record-open">Read dossier →</a>
        </div>
      </article>
      <div v-if="results.length === 0" class="empty-state" role="status">
        <span class="mono">NO MATCHING ACCESSION</span>
        <h3>No record meets those filters.</h3>
        <p>
          Try fewer keywords or another resource type. Empty sections reflect
          gaps in this small first collection, not proof that a source does not
          exist.
        </p>
        <button class="button button-outline" type="button" @click="reset">
          Reset filters</button
        ><a href="/submit-source" class="citation-link"
          >Suggest an original source →</a
        >
      </div>
    </div>
    <p class="finder-footnote">
      Source-page checks only. Product-link availability has not been measured.
      <a href="/methodology">Read the audit method →</a>
    </p>
  </section>
</template>
