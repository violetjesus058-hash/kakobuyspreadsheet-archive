<script setup>
import {
  siteName,
  discord,
  footerCategories,
  footerBrands,
} from "./site-data.js";
import { catalog, productRel, communityRel } from "./logic.mjs";

const browseLinks = [
  { label: "Complete archive", href: "/archive" },
  { label: "Master sheets", href: "/types/master-sheets" },
  { label: "Category indexes", href: "/types/category-indexes" },
  { label: "Batch logs", href: "/types/batch-logs" },
  { label: "Community curations", href: "/types/community-curations" },
];

const helpLinks = [
  { label: "Methodology", href: "/methodology" },
  { label: "Source status", href: "/status" },
  { label: "Changelog", href: "/changelog" },
  { label: "Submit a source", href: "/submit-source" },
];

const year = new Date().getFullYear();
</script>

<template>
  <footer class="archive-footer" aria-label="Site footer">
    <div class="archive-footer__shell">
      <div class="archive-footer__top">
        <section
          class="archive-footer__intro"
          aria-labelledby="archive-footer-title"
        >
          <a
            class="archive-footer__wordmark"
            href="/"
            id="archive-footer-title"
            >{{ siteName }}</a
          >
          <p class="archive-footer__description">
            A reading room for Kakobuy spreadsheets, source collections, and
            batch notes. Browse the archive, follow the sources, and keep the
            context in view.
          </p>
          <a
            class="archive-footer__cta"
            :href="catalog({}, 'footer')"
            target="_blank"
            :rel="productRel"
            >Open Kakobuy catalog ↗</a
          >
        </section>

        <nav
          class="archive-footer__group"
          aria-labelledby="archive-footer-categories"
        >
          <h2 id="archive-footer-categories">Explore categories</h2>
          <ul class="archive-footer__list archive-footer__categories">
            <li v-for="category in footerCategories" :key="category.value">
              <a
                :href="catalog({ category: category.value }, 'footer_category')"
                target="_blank"
                :rel="productRel"
                >{{ category.label }}
                <span class="archive-footer__external" aria-hidden="true"
                  >↗</span
                ></a
              >
            </li>
          </ul>
        </nav>

        <nav
          class="archive-footer__group"
          aria-labelledby="archive-footer-browse"
        >
          <h2 id="archive-footer-browse">Browse the archive</h2>
          <ul class="archive-footer__list">
            <li v-for="link in browseLinks" :key="link.href">
              <a :href="link.href">{{ link.label }}</a>
            </li>
          </ul>
        </nav>

        <nav
          class="archive-footer__group"
          aria-labelledby="archive-footer-help"
        >
          <h2 id="archive-footer-help">Help &amp; contribute</h2>
          <ul class="archive-footer__list">
            <li v-for="link in helpLinks" :key="link.href">
              <a :href="link.href">{{ link.label }}</a>
            </li>
            <li>
              <a :href="discord" target="_blank" :rel="communityRel"
                >Submit a source / report a dead link
                <span class="archive-footer__external" aria-hidden="true"
                  >↗</span
                ></a
              >
            </li>
          </ul>
        </nav>
      </div>

      <nav
        class="archive-footer__brands"
        aria-labelledby="archive-footer-brands"
      >
        <div class="archive-footer__section-heading">
          <h2 id="archive-footer-brands">Brand index</h2>
          <span class="archive-footer__caption"
            >Names to navigate by, not endorsements.</span
          >
        </div>
        <ul class="archive-footer__list archive-footer__brand-grid">
          <li v-for="brand in footerBrands" :key="brand.value">
            <a
              :href="catalog({ brand: brand.value }, 'footer_brand')"
              target="_blank"
              :rel="productRel"
              >{{ brand.label }}
              <span class="archive-footer__external" aria-hidden="true"
                >↗</span
              ></a
            >
          </li>
        </ul>
      </nav>

      <section
        class="archive-footer__disclosures"
        aria-label="Independence and source limitations"
      >
        <p>
          {{ siteName }} is an independent archive, not a store or official
          Kakobuy support. Catalog links may be referral links, and we may
          receive a commission.
        </p>
        <p>
          Source-level checks are not product guarantees. Discord is for source
          submissions, broken links, product-finding, and after-sales
          discussion—not orders or refunds.
        </p>
      </section>

      <div class="archive-footer__bottom">
        <span class="archive-footer__copyright"
          >© {{ year }} {{ siteName }}</span
        >
        <nav class="archive-footer__legal" aria-label="About and legal">
          <a href="/about">About this archive</a>
          <a href="/privacy-policy">Privacy policy</a>
        </nav>
      </div>
    </div>
  </footer>
</template>
