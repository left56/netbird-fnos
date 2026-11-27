<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { api, json } from "../api";
import FnButton from "../components/FnButton.vue";
import FnEmpty from "../components/FnEmpty.vue";
import FnPageHeader from "../components/FnPageHeader.vue";
import FnSwitch from "../components/FnSwitch.vue";
import FnTabs from "../components/FnTabs.vue";
import FnTag from "../components/FnTag.vue";
const all = ref<any[]>([]),
  selected = ref<Set<string>>(new Set()),
  tab = ref("all"),
  error = ref("");
const pending = computed(() => {
  const add: string[] = [], remove: string[] = [];
  for (const network of all.value) {
    const wasSelected = Boolean(network.selected);
    const isSelected = selected.value.has(network.id);
    if (isSelected && !wasSelected) add.push(network.id);
    if (wasSelected && !isSelected) remove.push(network.id);
  }
  return { add, remove };
});
const dirty = computed(() => pending.value.add.length + pending.value.remove.length > 0);
const shown = computed(() =>
  tab.value === "exit"
    ? all.value.filter((n) => n.exitNode)
    : tab.value === "overlap"
      ? all.value.filter((n) => n.overlap)
      : all.value,
);
async function load() {
  try {
    const result = await api<any>("/api/networks");
    all.value = result.all || [];
    selected.value = new Set(
      all.value.filter((n) => n.selected).map((n) => n.id),
    );
    error.value = "";
  } catch {
    error.value = "Networks 不可用。";
  }
}
function selectShown(on: boolean) { const next = new Set(selected.value); shown.value.forEach((network) => on ? next.add(network.id) : next.delete(network.id)); selected.value = next; }
function toggle(id: string, on: boolean) {
  const next = new Set(selected.value);
  on ? next.add(id) : next.delete(id);
  selected.value = next;
}
async function apply() {
  const { add, remove } = pending.value;
  if (
    !confirm(
      `将启用 ${add.length} 个、停用 ${remove.length} 个 Network，继续吗？`,
    )
  )
    return;
  try {
    if (add.length) await api("/api/networks/select", json({ ids: add, append: true }));
    if (remove.length)
      await api("/api/networks/deselect", json({ ids: remove }));
    await load();
  } catch {
    await load();
    error.value = "部分更改可能已应用，请检查当前网络状态后重试。";
  }
}
onMounted(load);
</script>
<template>
  <section class="networks-page">
    <FnPageHeader title="Networks" description="选择网络，确认后统一应用。" />
    <FnTabs v-model="tab" :items="[{ key: 'all', label: '全部' }, { key: 'overlap', label: '重叠' }, { key: 'exit', label: '出口' }]">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="toolbar">
        <div class="results"><strong>网络列表</strong><span>当前筛选 · {{ shown.length }} 个结果</span></div>
        <div class="batch-actions" aria-label="当前筛选结果的批量操作">
          <FnButton :disabled="!shown.length" @click="selectShown(true)">全选当前</FnButton>
          <FnButton :disabled="!shown.length" @click="selectShown(false)">取消当前</FnButton>
        </div>
      </div>
      <div v-if="shown.length" class="list">
        <div v-for="network in shown" :key="network.id" class="row">
          <div class="network-info">
            <strong>{{ network.name || '未命名网络' }}</strong>
            <small>{{ network.id }}</small>
            <div v-if="network.exitNode || network.overlap" class="network-tags">
              <FnTag v-if="network.exitNode" type="primary">出口</FnTag>
              <FnTag v-if="network.overlap" type="warning">重叠</FnTag>
            </div>
          </div>
          <FnSwitch
            :model-value="selected.has(network.id)"
            :label="`选择网络 ${network.name || '未命名网络'}，ID ${network.id}`"
            @update:model-value="toggle(network.id, $event)"
          />
        </div>
      </div>
      <FnEmpty v-else>此分类没有 Networks</FnEmpty>
    </FnTabs>
    <footer v-if="dirty" class="bar" aria-label="未保存的更改">
      <div class="bar-summary" role="status">
        <strong>待应用更改</strong>
        <span>全部分类 · 启用 {{ pending.add.length }} · 停用 {{ pending.remove.length }}</span>
      </div>
      <div class="bar-actions">
        <FnButton @click="load">取消更改</FnButton>
        <FnButton variant="primary" @click="apply">应用更改</FnButton>
      </div>
    </footer>
  </section>
</template>
<style scoped>
.networks-page { min-width: 0; }
.networks-page :deep(header .actions) { display: none; }
.networks-page :deep(.fn-tabs__list) {
  display: flex;
  flex-wrap: nowrap;
  gap: 24px;
  margin-bottom: 0;
}
.networks-page :deep(.fn-tabs__list button) { white-space: nowrap; }
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding-top: 18px;
}
.results { display: flex; align-items: baseline; gap: 10px; }
.results span, .row small { color: var(--fn-muted); font-size: 13px; }
.batch-actions, .bar-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.list { margin-top: 12px; border-top: 1px solid var(--fn-border); }
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--fn-border);
  scroll-margin-bottom: calc(180px + env(safe-area-inset-bottom, 0px));
}
.network-info { display: grid; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.network-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
.row > :last-child { flex: 0 0 auto; }
.bar {
  position: sticky;
  bottom: max(8px, env(safe-area-inset-bottom, 0px));
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  margin-top: 20px;
  padding: 14px 16px;
  background: #f3f7ff;
  border: 1px solid #d6e4ff;
  border-radius: 12px;
}
.bar-summary { display: grid; gap: 4px; min-width: 0; }
.bar-summary span { color: var(--fn-muted); font-size: 13px; }
.error { color: #c43226; }
@media (max-height: 400px) {
  .bar { position: static; }
}
@media (max-width: 600px) {
  .networks-page :deep(.fn-tabs__list) { gap: 0; }
  .networks-page :deep(.fn-tabs__list button) { flex: 1; min-width: 0; }
  .toolbar { padding-top: 14px; }
  .row { gap: 12px; padding: 14px 0; }
  .bar { padding: 12px; }
}
</style>
