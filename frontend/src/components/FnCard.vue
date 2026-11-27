<script setup lang="ts">
import { Card } from '../../vendor/fnos-ui/lib/index.js';
import ReactBridge from './ReactBridge.vue';
</script>
<template><ReactBridge :component="Card" has-slot><slot /></ReactBridge></template>
