<script setup>
import { useData, useRoute, Content } from "vitepress";
import HomePage from "./HomePage.vue";
import SiteFooter from "./SiteFooter.vue";
import CatalogLink from "./CatalogLink.vue";
import HeaderNavigation from "./HeaderNavigation.vue";
const { frontmatter, page } = useData();
const route = useRoute();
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
      >
      <nav
        id="primary-navigation"
        class="primary-navigation"
        aria-label="Primary navigation"
      >
        <HeaderNavigation :current-path="route.path" />
      </nav>
      <CatalogLink class="header-catalog" campaign="nav"
        >Open catalog <span aria-hidden="true">↗</span></CatalogLink
      >
    </div>
  </header>
  <main id="main" class="shell" tabindex="-1">
    <div v-if="page.isNotFound" class="not-found">
      <p class="eyebrow">404 / NO ACCESSION AT THIS ADDRESS</p>
      <h1>This shelf is empty.</h1>
      <p>
        The page does not exist. Return home to browse categories and reading
        guidance.
      </p>
      <a href="/" class="button button-clay">Return to the homepage →</a>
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
