<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from "vue";
import { headerMenuGroups } from "./navigation-data.js";

const props = defineProps({
  currentPath: { type: String, default: "/" },
});
const emit = defineEmits(["navigate"]);
const menus = ref(null);
const openGroup = ref(null);
let lastTrigger = null;

function closeMenu(restoreFocus = false) {
  openGroup.value = null;
  if (restoreFocus) lastTrigger?.focus();
}
function toggle(key, event) {
  lastTrigger = event.currentTarget;
  openGroup.value = openGroup.value === key ? null : key;
}
function selectLink() {
  closeMenu();
  emit("navigate");
}
function outsidePointer(event) {
  if (!menus.value?.contains(event.target)) closeMenu();
}
function focusOut(event) {
  if (!menus.value?.contains?.(event.relatedTarget)) closeMenu();
}
watch(
  () => props.currentPath,
  () => closeMenu(),
);
onMounted(() => {
  if (typeof document !== "undefined")
    document.addEventListener("pointerdown", outsidePointer);
});
onBeforeUnmount(() => {
  if (typeof document !== "undefined")
    document.removeEventListener("pointerdown", outsidePointer);
});
</script>

<template>
  <div
    ref="menus"
    class="header-menu-groups"
    @keydown.esc="closeMenu(true)"
    @focusout="focusOut"
  >
    <div
      v-for="group in headerMenuGroups"
      :key="group.key"
      class="header-menu-group"
    >
      <button
        :id="'header-trigger-' + group.key"
        type="button"
        class="header-menu-trigger"
        :aria-label="group.label"
        :aria-expanded="openGroup === group.key"
        :aria-controls="'header-panel-' + group.key"
        @click="toggle(group.key, $event)"
      >
        <span class="header-menu-label-full">{{ group.label }}</span>
        <span class="header-menu-label-short" aria-hidden="true">{{
          group.shortLabel
        }}</span>
        <span class="header-menu-chevron" aria-hidden="true">⌄</span>
      </button>
      <div
        v-show="openGroup === group.key"
        :id="'header-panel-' + group.key"
        class="header-menu-panel"
        :hidden="openGroup !== group.key"
        :aria-labelledby="'header-trigger-' + group.key"
      >
        <ul>
          <li v-for="link in group.links" :key="link.href">
            <a
              :href="link.href"
              :target="link.target"
              :rel="link.rel"
              :aria-current="link.href === currentPath ? 'page' : undefined"
              @click="selectLink"
            >
              {{ link.label }}
              <template v-if="link.target === '_blank'">
                <span aria-hidden="true">↗</span>
                <span class="sr-only"> (external, new tab)</span>
              </template>
            </a>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
