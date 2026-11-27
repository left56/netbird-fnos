<script setup lang="ts">
import { computed } from 'vue';
import { createElement } from 'react';
import { Tabs } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';

const props = defineProps<{ modelValue: string; items: { key: string; label: string }[] }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const target = document.createElement('span');
target.style.display = 'contents';
const reactProps = computed(() => ({
  value: props.modelValue,
  onChange: (value: string) => emit('update:modelValue', value),
  items: props.items.map(item => ({
    ...item,
    content: item.key === props.modelValue ? createElement('span', {
      style: { display: 'contents' },
      ref: (element: HTMLSpanElement | null) => { if (element && target.parentNode !== element) element.appendChild(target); },
    }) : null,
  })),
}));
</script>
<template>
  <ReactBridge :component="Tabs" :react-props="reactProps" />
  <Teleport :to="target"><slot /></Teleport>
</template>
<style scoped>
:deep(.fn-tabs__list) { margin-bottom: 18px; flex-wrap: wrap; row-gap: 8px; }
</style>
