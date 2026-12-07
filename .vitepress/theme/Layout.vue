<script setup>
import { ref, watch } from "vue";
import { useData, useRoute, Content } from "vitepress";
import HomePage from "./HomePage.vue";
import SiteFooter from "./SiteFooter.vue";
import CatalogLink from "./CatalogLink.vue";
const { frontmatter, page } = useData();
const route = useRoute();
const menuOpen = ref(false);
watch(
  () => route.path,
  () => {
    menuOpen.value = false;
  },
);
const nav = [
  { href: "/#categories", label: "Categories" },
  { href: "/archive", label: "Source archive" },
  { href: "/methodology", label: "Reading guide" },
  { href: "/status", label: "Check scope" },
];
</script>
<template>
  <a href="#main" class="skip-link">Skip to content</a>
  <header class="site-header">
    <div class="shell header-inner">
      <a
        class="site-wordmark"
        href="/"
        aria-label="Kakobuy Spreadsheet Archive home"
        ><img
          src="/images/archive-mark.png"
          width="43"
          height="43"
          alt="Kakobuy Spreadsheet Archive independent catalog mark"
        /><span
          >Kakobuy<span class="wordmark-second">Spreadsheet Archive</span></span
        ></a
      ><button
        class="menu-toggle"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="primary-navigation"
        @click="menuOpen = !menuOpen"
      >
        {{ menuOpen ? "Close −" : "Menu +" }}
      </button>
      <nav
        id="primary-navigation"
        :class="['primary-navigation', { 'is-open': menuOpen }]"
        aria-label="Primary navigation"
      >
        <a
          v-for="item in nav"
          :key="item.href"
          :href="item.href"
          :aria-current="route.path === item.href ? 'page' : undefined"
          @click="menuOpen = false"
          >{{ item.label }}</a
        ><CatalogLink campaign="nav"
          >Open catalog <span aria-hidden="true">↗</span></CatalogLink
        >
      </nav>
    </div>
  </header>
  <main id="main" class="shell" tabindex="-1">
    <div v-if="page.isNotFound" class="not-found">
      <p class="eyebrow">404 / NO ACCESSION AT THIS ADDRESS</p>
      <h1>This shelf is empty.</h1>
      <p>
        The page does not exist. The public archive lists every available
        accession and reading guide.
      </p>
      <a href="/archive" class="button button-clay">Return to the archive →</a>
    </div>
    <HomePage v-else-if="frontmatter.home" />
    <div
      v-else-if="frontmatter.record || frontmatter.typePage"
      class="structured-page"
    >
      <Content />
    </div>
    <article v-else class="document-page">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Archive home</a><span aria-hidden="true">/</span
        ><span>{{ frontmatter.breadcrumb || page.title }}</span>
      </nav>
      <Content />
    </article>
  </main>
  <SiteFooter />
</template>
