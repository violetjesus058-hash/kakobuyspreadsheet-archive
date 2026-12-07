<script setup>
import { catalogCategories } from "./catalog-data.js";
import { catalog, productRel } from "./logic.mjs";
</script>

<template>
  <section
    id="categories"
    class="category-section"
    aria-labelledby="category-heading"
  >
    <header class="category-heading">
      <p><small>EXTERNAL CATALOG / NOT ARCHIVE FILTERS</small></p>
      <h2 id="category-heading">Browse the Kakobuy catalog by category</h2>
      <p>
        Choose a category to explore the external catalog. For the context
        behind shared sources, visit the archive instead.
      </p>
    </header>

    <div class="category-grid">
      <a
        v-for="item in catalogCategories"
        :key="item.key"
        class="category-card"
        :href="catalog({ category: item.category }, 'category_' + item.key)"
        target="_blank"
        :rel="productRel"
      >
        <img
          class="category-art"
          :src="item.image"
          :alt="item.alt"
          width="512"
          height="512"
          loading="lazy"
          decoding="async"
        />
        <h3 class="category-title">{{ item.label }}</h3>
        <p class="category-note">{{ item.note }}</p>
        <span class="category-disclosure">
          Open catalog <span aria-hidden="true">↗</span> (new tab)
        </span>
      </a>
    </div>

    <p class="category-disclosure">
      These editorial illustrations represent categories, not photographed
      products, quality-control (QC) photos, or stock. External catalog links
      are separate from the archive's source records.
    </p>
    <p>
      <a href="/archive">Inspect source context in the archive →</a>
    </p>
  </section>
</template>
