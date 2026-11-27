<script setup lang="ts">
import { Switch } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
defineProps<{ modelValue: boolean; label: string; disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
function change(event: { target: HTMLInputElement }) { emit('update:modelValue', event.target.checked); }
</script>
<template><ReactBridge :component="Switch" :react-props="{ checked: modelValue, disabled, onChange: change, 'aria-label': label }" /></template>
