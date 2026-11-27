<script setup lang="ts">
import { Badge } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
withDefaults(defineProps<{ type?: 'primary' | 'success' | 'warning' | 'muted' }>(), { type: 'muted' });
</script>
<template><ReactBridge :component="Badge" :react-props="{ tone: type === 'primary' ? 'info' : type === 'muted' ? 'neutral' : type }" has-slot><slot /></ReactBridge></template>
