<script setup>
import { catalog, productRel } from "./logic.mjs";
defineProps({
  campaign: { type: String, default: "catalog" },
  filters: { type: Object, default: () => ({}) },
  secondary: Boolean,
  inline: Boolean,
});
</script>
<template>
  <a
    :href="catalog(filters, campaign)"
    target="_blank"
    :rel="productRel"
    :class="
      inline
        ? 'citation-link'
        : ['button', secondary ? 'button-outline' : 'button-clay']
    "
    ><slot>Open Kakobuy Catalog Viewer ↗</slot
    ><span class="sr-only"> (external, new tab)</span></a
  >
</template>
