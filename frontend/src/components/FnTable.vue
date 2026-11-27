<template>
  <div class="table-wrap">
    <table class="fn-table">
      <slot />
    </table>
  </div>
</template>
<style scoped>
.table-wrap {
  overflow: auto;
  border: 1px solid var(--fn-border);
  border-radius: 11px;
}
</style>
