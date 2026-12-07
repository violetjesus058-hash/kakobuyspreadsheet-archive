<script setup>
import { computed } from "vue";
import { catalog, productRel, communityRel } from "./logic.mjs";
const props = defineProps({
  url: { type: String, required: true },
  campaign: { type: String, default: "source_citation" },
});
const isCatalog = computed(
  () => new URL(props.url).hostname === "productsite-8wf.pages.dev",
);
const href = computed(() => {
  if (!isCatalog.value) return props.url;
  const source = new URL(props.url);
  return catalog(
    {
      category: source.searchParams.get("category"),
      brand: source.searchParams.get("brand"),
    },
    props.campaign,
  );
});
</script>
<template>
  <a :href="href" target="_blank" :rel="isCatalog ? productRel : communityRel"
    ><slot /> <span aria-hidden="true">↗</span
    ><span class="sr-only"> (external, new tab)</span></a
  >
</template>
