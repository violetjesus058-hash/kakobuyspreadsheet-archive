<script setup>
import { computed } from "vue";
import { types, records } from "./site-data.js";
import ArchiveFinder from "./ArchiveFinder.vue";
const props = defineProps({ typeKey: { type: String, required: true } });
const type = computed(() => types.find((t) => t.key === props.typeKey));
const count = computed(
  () => records.filter((r) => r.type === props.typeKey).length,
);
</script>
<template>
  <div v-if="type" class="type-page">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Archive home</a><span>/</span
      ><a href="/archive">Resource types</a><span>/</span
      ><span>{{ type.label }}</span>
    </nav>
    <header class="page-heading">
      <p class="eyebrow">
        FINDING AID / {{ count }} {{ count === 1 ? "ACCESSION" : "ACCESSIONS" }}
      </p>
      <h1>Kakobuy {{ type.label }}</h1>
      <p class="lead">{{ type.definition }}</p>
    </header>
    <div class="type-context">
      <section>
        <h2>What belongs in this section</h2>
        <p>{{ type.context }}</p>
        <p>{{ type.criteria }}</p>
      </section>
      <aside>
        <span class="eyebrow">COLLECTION NOTE</span>
        <p>{{ type.next }}</p>
        <a href="/submit-source" class="citation-link"
          >Submit an original source →</a
        >
      </aside>
    </div>
    <ArchiveFinder :initial-type="typeKey" :key="typeKey" />
    <p class="type-navigation">
      Browse another format:
      <a
        v-for="other in types.filter((t) => t.key !== typeKey)"
        :href="'/types/' + other.slug"
        :key="other.key"
        >{{ other.label }} →</a
      >
    </p>
  </div>
</template>
