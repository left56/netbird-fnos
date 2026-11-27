<script setup lang="ts">
import { onMounted, ref } from "vue";
import { api } from "../api";
import FnButton from "../components/FnButton.vue";
import FnCard from "../components/FnCard.vue";
import FnPageHeader from "../components/FnPageHeader.vue";
import FnTag from "../components/FnTag.vue";

interface ClientInfo {
  version?: string;
  arch?: string;
  source?: string;
  capabilities?: { profiles?: boolean; networks?: boolean; exitNode?: boolean; jsonStatus?: boolean };
}
const client = ref<ClientInfo>();
const error = ref("");
async function refresh() {
  try { client.value = await api<ClientInfo>("/api/client"); error.value = ""; }
  catch { error.value = "无法读取客户端信息。"; }
}
onMounted(refresh);
</script>
<template>
  <FnPageHeader title="客户端信息" description="查看当前 NetBird 客户端及其可用能力"><FnButton @click="refresh">刷新</FnButton></FnPageHeader>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div v-if="client" class="client-grid">
    <FnCard><p class="eyebrow">当前客户端</p><h2>{{ client.version || "不可用" }}</h2><p class="fn-note">{{ client.arch || "架构未知" }} · {{ client.source || "来源未知" }}</p></FnCard>
    <FnCard><h2 class="section-title">客户端能力</h2><p class="fn-note">功能取决于当前客户端及服务状态。</p><div class="capabilities"><div v-for="item in [{key:'profiles', label:'配置文件'}, {key:'networks', label:'网络路由'}, {key:'exitNode', label:'出口节点'}, {key:'jsonStatus', label:'结构化状态'}]" :key="item.key"><span>{{ item.label }}</span><FnTag :type="client.capabilities?.[item.key as keyof NonNullable<ClientInfo['capabilities']>] ? 'success' : 'muted'">{{ client.capabilities?.[item.key as keyof NonNullable<ClientInfo['capabilities']>] ? '可用' : '未报告' }}</FnTag></div></div></FnCard>
  </div>
</template>
<style scoped>
.client-grid{display:grid;grid-template-columns:minmax(220px,.7fr) minmax(300px,1.3fr);gap:16px}.eyebrow{margin:0;color:var(--fn-muted);font-size:13px}h2{margin:12px 0 8px;font-size:24px}.section-title{margin:0 0 8px;font-size:17px}.capabilities{display:grid;margin-top:16px}.capabilities>div{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-top:1px solid var(--fn-border);font-size:14px}.error{color:#c43226}@media(max-width:700px){.client-grid{grid-template-columns:1fr}}
</style>
