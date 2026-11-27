<script setup lang="ts">
import { computed } from 'vue';
import { createElement } from 'react';
import { Select } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
const props = defineProps<{ modelValue?: string; options: { value: string; label: string }[] }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const reactProps = computed(() => ({
  value: props.modelValue,
  onChange: (event: { target: HTMLSelectElement }) => emit('update:modelValue', event.target.value),
  children: props.options.map(option => createElement('option', { key: option.value, value: option.value }, option.label)),
}));
</script>
<template><ReactBridge :component="Select" :react-props="reactProps" class="select" /></template>
<style scoped>
:deep(.fn-select-field), :deep(.select) { width: 100%; }
</style>
