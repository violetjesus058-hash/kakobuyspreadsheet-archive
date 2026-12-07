<script setup>
import { computed } from "vue";
import { records, types } from "./site-data.js";
import { recordPath, dateLabel } from "./logic.mjs";
import StatusStamp from "./StatusStamp.vue";
import CatalogLink from "./CatalogLink.vue";
import SourceLink from "./SourceLink.vue";
import RevisionLog from "./RevisionLog.vue";
const props = defineProps({ recordId: { type: String, required: true } });
const record = computed(() => records.find((r) => r.id === props.recordId));
const type = computed(() => types.find((t) => t.key === record.value?.type));
const replacement = computed(() =>
  records.find((r) => r.id === record.value?.replacementId),
);
const sourceLabel = (url) => {
  const source = new URL(url);
  return source.hostname + (source.pathname === "/" ? "" : source.pathname);
};
const narratives = [
  { key: "provenance", label: "Provenance", number: "01" },
  { key: "inclusionRationale", label: "Inclusion Rationale", number: "02" },
  { key: "auditScope", label: "Audit Scope", number: "03" },
  { key: "curatorNote", label: "Curator Note", number: "04" },
];
</script>
<template>
  <div v-if="record" class="dossier-page">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Archive home</a><span aria-hidden="true">/</span
      ><a href="/archive">Accessions</a><span aria-hidden="true">/</span
      ><span>{{ record.id }}</span>
    </nav>
    <header class="dossier-header">
      <div class="dossier-topline">
        <span
          :class="[
            'mono accession-large',
            { 'struck-id': ['dead', 'superseded'].includes(record.status) },
          ]"
          >{{ record.id }}</span
        ><StatusStamp :status="record.status" :date="record.checkedAt" />
      </div>
      <p class="eyebrow">SOURCE DOSSIER / {{ type?.label }}</p>
      <h1>{{ record.title }}</h1>
      <p class="lead">{{ record.summary }}</p>
      <dl class="dossier-meta">
        <div>
          <dt>LOCAL ACCESSION</dt>
          <dd>{{ dateLabel(record.accessioned) }}</dd>
        </div>
        <div>
          <dt>ATTRIBUTION</dt>
          <dd>
            {{ record.publisher
            }}<span>Publisher label, not verified identity</span>
          </dd>
        </div>
        <div>
          <dt>RESOURCE FORMAT</dt>
          <dd>
            <a :href="'/types/' + type?.slug">{{ type?.label }} →</a>
          </dd>
        </div>
      </dl>
    </header>
    <div class="dossier-columns">
      <div class="dossier-narrative">
        <section
          v-for="field in narratives"
          :key="field.key"
          class="narrative-section"
        >
          <span class="section-number">{{ field.number }}</span>
          <div>
            <h2>{{ field.label }}</h2>
            <p>{{ record[field.key] }}</p>
            <p v-if="field.key === 'provenance'" class="author-note">
              {{ record.author }}
            </p>
          </div>
        </section>
        <section class="narrative-section">
          <span class="section-number">05</span>
          <div>
            <h2>Evidence &amp; unresolved claims</h2>
            <p>
              These are source-page observations, not certification. The
              following claims remain outside this check.
            </p>
            <ul class="limitations-list">
              <li v-for="claim in record.unverifiedClaims" :key="claim">
                {{ claim }}
              </li>
            </ul>
            <div class="evidence-citations">
              <SourceLink
                v-for="(url, index) in record.evidenceUrls"
                :key="url"
                :url="url"
                :campaign="'dossier_evidence_' + record.slug"
                >[{{ index + 1 }}] {{ sourceLabel(url) }}</SourceLink
              >
            </div>
          </div>
        </section>
      </div>
      <aside
        class="dossier-sidebar"
        aria-label="Source access and audit summary"
      >
        <div class="source-card">
          <span class="eyebrow">CONSULT THE RECORD</span>
          <h2>One source.<br />Two distinct paths.</h2>
          <SourceLink
            :url="record.sourceUrl"
            :campaign="'dossier_source_' + record.slug"
            class="button button-outline"
            >Read original source</SourceLink
          ><CatalogLink :campaign="'dossier_' + record.slug"
            >Open Kakobuy Catalog Viewer</CatalogLink
          >
          <p class="sidebar-disclosure">
            The viewer is the supplied external catalog, not a verified mirror,
            replacement or migration of this source. Catalog links may bring a
            referral benefit.
          </p>
        </div>
        <div class="audit-card">
          <span class="eyebrow">RECORDED CHECK</span>
          <p class="audit-card-date">{{ dateLabel(record.checkedAt) }}</p>
          <dl>
            <div>
              <dt>Page-level check</dt>
              <dd>
                {{
                  record.status === "source-checked"
                    ? "Completed within stated scope"
                    : "See recorded evidence"
                }}
              </dd>
            </div>
            <div>
              <dt>Product links sampled</dt>
              <dd>{{ record.productLinksTested }}</dd>
            </div>
            <div>
              <dt>Item-link availability</dt>
              <dd>Not measured</dd>
            </div>
            <div>
              <dt>Automated monitoring</dt>
              <dd>Not running</dd>
            </div>
          </dl>
          <a href="/methodology" class="citation-link"
            >How to read this status →</a
          >
        </div>
        <div v-if="replacement" class="replacement-card">
          <span class="eyebrow">DOCUMENTED SUCCESSOR</span
          ><a :href="recordPath(replacement)">{{ replacement.id }} →</a>
          <p>{{ record.replacementEvidence }}</p>
        </div>
        <div class="sidebar-report">
          <p>Know the original author?<br />Found a changed destination?</p>
          <a href="/submit-source" class="citation-link"
            >Add context or report a link →</a
          >
        </div>
      </aside>
    </div>
    <section class="dossier-history">
      <div class="section-heading">
        <div>
          <p class="eyebrow">LOCAL RECORD HISTORY</p>
          <h2>Later changes start here.</h2>
        </div>
        <a href="/changelog">All accession notes →</a>
      </div>
      <RevisionLog :record-id="record.id" />
    </section>
  </div>
  <div v-else class="not-found">
    <h1>Accession not found.</h1>
    <p>This ID is not in the public archive.</p>
    <a href="/archive">Return to the archive →</a>
  </div>
</template>
