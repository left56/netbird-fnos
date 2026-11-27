<script setup lang="ts">
import { Dialog } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();
</script>
<template><ReactBridge :component="Dialog" :react-props="{ open, title, onClose: () => emit('close') }" has-slot><div class="dialog-body"><slot /></div><footer class="dialog-footer"><slot name="footer" /></footer></ReactBridge></template>
<style scoped>
.dialog-body { padding: 16px 0; }
.dialog-footer { display: flex; justify-content: flex-end; gap: 8px; padding-top: 16px; border-top: 1px solid var(--fn-border); }
</style>
