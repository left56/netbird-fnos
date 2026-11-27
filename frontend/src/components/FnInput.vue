<script setup lang="ts">
import { Input } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
defineProps<{ modelValue?: string; placeholder?: string; type?: string; disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
function change(event: { target: HTMLInputElement }) { emit('update:modelValue', event.target.value); }
</script>
<template><ReactBridge :component="Input" :react-props="{ value: modelValue ?? '', placeholder, type: type || 'text', disabled, onChange: change }" /></template>
