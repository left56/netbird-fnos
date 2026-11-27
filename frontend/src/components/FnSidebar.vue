<script setup lang="ts">
defineProps<{ items: { path: string; label: string; icon?: string }[] }>();
</script>
<template>
  <aside>
    <div class="brand">
      <span>◈</span><strong>NetBird</strong><small>fnOS</small>
    </div>
    <nav>
      <RouterLink v-for="item in items" :key="item.path" :to="item.path"><span>{{ item.icon }}</span>{{ item.label }}</RouterLink>
    </nav>
  </aside>
</template>
<style scoped>
aside {
  width: 232px;
  min-height: 100vh;
  padding: 22px 14px;
  background: var(--fn-sidebar);
  border-right: 1px solid var(--fn-border);
}
.brand {
  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 0 12px 22px;
}
.brand span {
  color: var(--fn-primary);
  font-size: 24px;
}
.brand small {
  color: var(--fn-muted);
}
nav {
  display: grid;
  gap: 4px;
}
a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border-radius: 10px;
  color: #556070;
  text-decoration: none;
  font-size: 14px;
}
a span { width: 18px; text-align: center; color: #7b8797; font-size: 17px; }
a.router-link-exact-active {
  background: #fff;
  color: var(--fn-primary);
  font-weight: 600;
  box-shadow: 0 1px 4px #1018280d;
}
a.router-link-exact-active span { color: var(--fn-primary); }
@media (max-width: 700px) {
  aside { width: 100%; min-height: 0; padding: 12px; border-right: 0; border-bottom: 1px solid var(--fn-border); }
  .brand { padding: 0 8px 10px; }
  nav { display: flex; overflow-x: auto; }
  a { flex: 0 0 auto; padding: 9px 11px; }
}
</style>
