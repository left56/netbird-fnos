<script setup lang="ts">
import { normalizeClass, onBeforeUnmount, onMounted, onUpdated, ref, useAttrs, watchEffect } from 'vue';
import { createElement, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';

// Vue owns the slot DOM; React owns only the component surrounding it.
defineOptions({ inheritAttrs: false });
const props = defineProps<{ component: ComponentType<any>; reactProps?: Record<string, unknown>; hasSlot?: boolean }>();
const attrs = useAttrs();
const host = ref<HTMLElement>();
const slotTarget = document.createElement('span');
slotTarget.style.display = 'contents';
let root: Root | undefined;

function render() {
  if (!root) return;
  const forwarded = { ...attrs, ...props.reactProps } as Record<string, unknown>;
  if ('class' in forwarded) { forwarded.className = normalizeClass(forwarded.class); delete forwarded.class; }
  for (const attr of Array.from(host.value?.attributes ?? [])) {
    if (attr.name.startsWith('data-v-')) forwarded[attr.name] = '';
  }
  const child = props.hasSlot ? createElement('span', {
    style: { display: 'contents' },
    ref: (element: HTMLSpanElement | null) => { if (element && slotTarget.parentNode !== element) element.appendChild(slotTarget); },
  }) : undefined;
  root.render(props.hasSlot ? createElement(props.component, forwarded, child) : createElement(props.component, forwarded));
}
onMounted(() => { root = createRoot(host.value!); render(); });
onUpdated(render);
watchEffect(() => { void props.reactProps; void props.component; Object.values(attrs); render(); });
onBeforeUnmount(() => { root?.unmount(); });
</script>
<template>
  <span ref="host" style="display: contents"></span>
  <Teleport v-if="hasSlot" :to="slotTarget"><slot /></Teleport>
</template>
