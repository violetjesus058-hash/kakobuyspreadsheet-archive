<script setup>
import { computed, ref } from "vue";
import { records } from "./site-data.js";
import { allRevisions, dateLabel, validChanges } from "./logic.mjs";
import SourceLink from "./SourceLink.vue";
const props = defineProps({
  recordId: String,
  limit: { type: Number, default: 0 },
});
const expanded = ref([]);
const entries = computed(() => {
  const list = allRevisions(
    props.recordId ? records.filter((r) => r.id === props.recordId) : records,
  );
  return props.limit > 0 ? list.slice(0, props.limit) : list;
});
const sourceDomain = (url) => new URL(url).hostname;
function toggle(key) {
  expanded.value = expanded.value.includes(key)
    ? expanded.value.filter((x) => x !== key)
    : [...expanded.value, key];
}
</script>
<template>
  <div class="revision-log">
    <article v-for="entry in entries" :key="entry.key" class="revision-entry">
      <div class="revision-date">
        <span>{{ dateLabel(entry.at) }}</span
        ><a :href="entry.href">{{ entry.recordId }}</a>
      </div>
      <div class="revision-main">
        <h3>{{ entry.title }}</h3>
        <p>{{ entry.note }}</p>
        <button
          type="button"
          class="text-button"
          :aria-expanded="expanded.includes(entry.key)"
          :aria-controls="'revision-' + entry.key"
          @click="toggle(entry.key)"
        >
          {{ expanded.includes(entry.key) ? "Close" : "Inspect" }} record
          evidence
          <span aria-hidden="true">{{
            expanded.includes(entry.key) ? "−" : "+"
          }}</span>
        </button>
        <div
          v-show="expanded.includes(entry.key)"
          :id="'revision-' + entry.key"
          class="revision-evidence"
        >
          <p v-if="entry.kind === 'accession'">
            Initial accession. No earlier local version exists for comparison.
            The check date is the observation date, not a claim about when the
            source was first published.
          </p>
          <dl v-if="validChanges(entry).length" class="field-diffs">
            <div v-for="change in validChanges(entry)" :key="change.field">
              <dt>{{ change.field }}</dt>
              <dd>
                <del>{{ change.before ?? "Not previously recorded" }}</del> →
                <ins>{{ change.after ?? "Removed" }}</ins>
              </dd>
            </div>
          </dl>
          <p v-else>No previous-field differences are asserted.</p>
          <ul class="evidence-links">
            <li v-for="(url, index) in entry.evidenceUrls" :key="url">
              <SourceLink
                :url="url"
                :campaign="'revision_' + entry.recordId.toLowerCase()"
                >Original evidence {{ index + 1
                }}<span class="evidence-domain">{{
                  sourceDomain(url)
                }}</span></SourceLink
              >
            </li>
          </ul>
        </div>
      </div>
    </article>
    <p v-if="entries.length === 0" class="empty-state">
      No revision has been recorded for this accession.
    </p>
  </div>
</template>
