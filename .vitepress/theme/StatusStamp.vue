<script setup>
import { computed } from "vue";
import { statuses } from "./site-data.js";
import { dateLabel } from "./logic.mjs";
const props = defineProps({
  status: { type: String, required: true },
  date: String,
  compact: Boolean,
});
const entry = computed(
  () => statuses.find((s) => s.key === props.status) || statuses[1],
);
</script>
<template>
  <span :class="['status-stamp', status]" :title="entry.meaning"
    >{{ entry.stamp
    }}<span v-if="date && !compact" class="stamp-date">
      · {{ dateLabel(date) }}</span
    ></span
  >
</template>
