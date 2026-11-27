<script setup lang="ts">
import { Button } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
withDefaults(defineProps<{ variant?: 'primary' | 'default' | 'danger'; disabled?: boolean }>(), { variant: 'default' });
</script>
<template><ReactBridge :component="Button" :react-props="{ variant: variant === 'default' ? 'secondary' : variant, disabled }" has-slot><slot /></ReactBridge></template>
