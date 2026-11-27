<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { api, json } from "../api";
import FnButton from "../components/FnButton.vue";
import FnCard from "../components/FnCard.vue";
import FnDialog from "../components/FnDialog.vue";
import FnFormItem from "../components/FnFormItem.vue";
import FnInput from "../components/FnInput.vue";
import FnPageHeader from "../components/FnPageHeader.vue";
import FnSwitch from "../components/FnSwitch.vue";
import FnTag from "../components/FnTag.vue";

const profiles = ref<any[]>([]), selectedID = ref(""), error = ref(""), notice = ref("");
const createOpen = ref(false), removeOpen = ref(false);
const draft = ref<any>({}), original = ref<any>({});
const createDraft = ref({ name:"", managementURL:"", setupKey:"", selectAfterCreate:true, connectAfterCreate:false });
const selected = computed(() => profiles.value.find((profile) => profile.id === selectedID.value) || profiles.value[0]);
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(original.value));
async function load(keep = true) { try { const result = await api<any[]>("/api/profiles"); profiles.value = result.map((detail) => ({ ...detail.metadata, ...detail.runtime, config: detail.config || {}, source: detail.source })); if (!keep || !profiles.value.some((item) => item.id === selectedID.value)) selectedID.value = profiles.value.find((item) => item.active)?.id || profiles.value[0]?.id || ""; beginEdit(); error.value=""; } catch (e) { error.value=e instanceof Error && e.message === "PROFILE_DAEMON_UNAVAILABLE" ? "无法读取 Profiles：NetBird 服务不可用，请检查服务状态后重试。（PROFILE_DAEMON_UNAVAILABLE）" : "无法读取 Profiles，请稍后重试。"; } }
function beginEdit(){ if(!selected.value)return; original.value={...selected.value.config,name:selected.value.config?.name||selected.value.name||""}; draft.value={...original.value}; notice.value=""; }
function choose(id:string){ if(dirty.value && !confirm("当前配置尚未保存，仍要切换吗？")) return; selectedID.value=id; beginEdit(); }
async function create(){try{await api("/api/profiles",json({name:createDraft.value.name,config:{managementURL:createDraft.value.managementURL},setupKey:createDraft.value.setupKey,selectAfterCreate:createDraft.value.selectAfterCreate,connectAfterCreate:createDraft.value.setupKey!==""||createDraft.value.connectAfterCreate}));createOpen.value=false;createDraft.value={name:"",managementURL:"",setupKey:"",selectAfterCreate:true,connectAfterCreate:false};await load(false)}catch{error.value="无法创建 Profile。"}}
async function save(){if(!selected.value)return;try{const config={...draft.value,interfacePort:Number(draft.value.interfacePort||0),mtu:Number(draft.value.mtu||0),wireGuardPort:Number(draft.value.wireGuardPort||0),dnsRouteInterval:Number(draft.value.dnsRouteInterval||0)};const result:any=await api(`/api/profiles/${encodeURIComponent(selected.value.id)}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({config})});original.value={...config};await load();notice.value=result.restartRequired?"配置已保存；断开后从此页面连接时应用。":"配置已保存。"}catch{error.value="配置校验或保存失败。"}}
async function selectProfile(){if(!selected.value||selected.value.active)return;if(!confirm("切换 Profile 会中断当前连接，继续吗？"))return;try{await api(`/api/profiles/${encodeURIComponent(selected.value.id)}/select`,json({}));await load(false)}catch{error.value="切换 Profile 失败。"}}
async function connect(){if(!selected.value)return;try{await api(`/api/profiles/${encodeURIComponent(selected.value.id)}/${selected.value.connected?"disconnect":"connect"}`,json({}));await load()}catch{error.value="连接操作失败。"}}
async function remove(){if(!selected.value)return;try{await api(`/api/profiles/${encodeURIComponent(selected.value.id)}`,{method:"DELETE"});removeOpen.value=false;await load(false)}catch{error.value="无法删除 default、活动或仍已连接的 Profile。"}}
const ssoURL = ref(""), ssoMessage = ref("");
let ssoTimer: ReturnType<typeof setTimeout> | undefined;
async function startSSO() {
  if (!selected.value || dirty.value) { error.value = "请先保存配置更改。"; return; }
  const id = selected.value.id;
  ssoURL.value = ""; ssoMessage.value = "正在准备登录…"; error.value = "";
  try {
    const result = await api<any>(`/api/profiles/${encodeURIComponent(id)}/sso/start`, json({}));
    const url = new URL(result.verificationURI);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("invalid URL");
    ssoURL.value = url.href; ssoMessage.value = "请打开登录链接并完成授权。";
    const poll = async () => {
      try {
        const session = await api<any>(`/api/profiles/${encodeURIComponent(id)}/sso/${encodeURIComponent(result.session.id)}`);
        if (session.status === "pending") { ssoTimer = setTimeout(poll, 2000); return; }
        ssoURL.value = ""; ssoMessage.value = session.status === "completed" ? "登录完成。" : "登录未完成，请重试。";
        await load();
      } catch { ssoMessage.value = "无法获取登录状态，请重试。"; }
    };
    ssoTimer = setTimeout(poll, 2000);
  } catch { ssoMessage.value = "无法开始登录，请确认配置文件已切换且未连接。"; }
}
onMounted(() => void load(false));
onUnmounted(() => { if (ssoTimer) clearTimeout(ssoTimer); });
</script>
<template>
  <FnPageHeader title="Profiles" description="切换与编辑独立连接配置"><template #default><FnButton variant="primary" @click="createOpen=true">添加配置文件</FnButton></template></FnPageHeader>
  <p v-if="error" class="error">{{error}}</p>
  <div class="profile-workspace">
    <FnCard class="profile-rail"><p class="rail-title">配置文件</p><div class="profile-list"><button v-for="profile in profiles" :key="profile.id" class="profile-row" :class="{active:profile.id===selectedID}" @click="choose(profile.id)"><span class="person">◎</span><span><strong>{{profile.name}}</strong><small>{{profile.connected?"已连接":profile.config?.managementURL||"未连接"}}</small></span><FnTag v-if="profile.active" type="primary">活动</FnTag></button></div><FnButton class="rail-add" @click="createOpen=true">+ 添加配置文件</FnButton></FnCard>
    <FnCard v-if="selected" class="settings">
      <header class="settings-head"><div><div class="title-line"><h2>{{selected.name}}</h2><FnTag v-if="selected.active" type="success">当前活动</FnTag><FnTag v-if="selected.default" type="primary">默认</FnTag></div><p>{{selected.connected?"已连接到 NetBird 网络":"当前未连接"}} · {{selected.id}}</p></div><div class="head-actions"><FnButton v-if="!selected.active" @click="selectProfile">切换</FnButton><FnButton variant="primary" @click="connect">{{selected.connected?"断开":"连接"}}</FnButton></div></header>
      <div class="form-area"><p class="fn-section-label">连接</p><FnFormItem label="Profile 名称"><span>{{selected.name}}</span></FnFormItem><FnFormItem label="Management URL" hint="仅保存到本应用；断开后从本页面连接时通过 NetBird CLI 应用。初次留空表示沿用 NetBird 原有设置；设置后不能清空，可更换地址。"><FnInput v-model="draft.managementURL" placeholder="https://api.netbird.io"/></FnFormItem><p class="fn-note">其他网络、安全和高级设置请使用官方 NetBird CLI 配置。本页面不会应用之前保存的这些设置。</p><div v-if="selected.active && !selected.connected"><FnButton @click="startSSO">通过浏览器登录</FnButton><p v-if="ssoMessage">{{ssoMessage}} <a v-if="ssoURL" :href="ssoURL" target="_blank" rel="noopener noreferrer">打开登录页面</a></p></div></div>
      <footer class="save-bar"><p v-if="notice" class="notice">{{notice}}</p><span v-else>{{dirty?"存在未保存的配置更改":""}}</span><div><FnButton v-if="!selected.default&&!selected.active" variant="danger" @click="removeOpen=true">删除</FnButton><FnButton :disabled="!dirty" @click="beginEdit">取消更改</FnButton><FnButton variant="primary" :disabled="!dirty" @click="save">保存更改</FnButton></div></footer>
    </FnCard>
  </div>
  <FnDialog :open="createOpen" title="添加配置文件" @close="createOpen=false"><div class="dialog-form"><FnFormItem label="Profile 名称"><FnInput v-model="createDraft.name" placeholder="例如：工作网络"/></FnFormItem><FnFormItem label="Management URL"><FnInput v-model="createDraft.managementURL" placeholder="https://api.netbird.io"/></FnFormItem><FnFormItem label="Setup Key（可选，填写后立即连接）"><FnInput v-model="createDraft.setupKey" type="password"/></FnFormItem><div class="switch-row compact"><span>创建后切换</span><FnSwitch v-model="createDraft.selectAfterCreate" label="创建后切换"/></div><div class="switch-row compact"><span>创建后连接</span><FnSwitch v-model="createDraft.connectAfterCreate" label="创建后连接"/></div></div><template #footer><FnButton @click="createOpen=false">取消</FnButton><FnButton variant="primary" @click="create">添加配置文件</FnButton></template></FnDialog>
  <FnDialog :open="removeOpen" title="删除配置文件" @close="removeOpen=false"><p>确认删除 <strong>{{selected?.name}}</strong>？此操作无法撤销。</p><template #footer><FnButton @click="removeOpen=false">取消</FnButton><FnButton variant="danger" @click="remove">删除</FnButton></template></FnDialog>

</template>
<style scoped>
.profile-workspace{display:grid;grid-template-columns:265px minmax(0,1fr);gap:16px;align-items:start}.profile-rail{padding:12px}.rail-title{margin:6px 8px;font-weight:700}.profile-rail>.fn-note{margin:0 8px 13px}.profile-list{display:grid;gap:5px}.profile-row{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:10px;background:transparent;padding:11px;text-align:left;color:var(--fn-text)}.profile-row.active{background:var(--fn-primary-soft)}.profile-row>span:nth-child(2){display:grid;gap:3px;flex:1;min-width:0}.profile-row small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--fn-muted);font-size:12px}.person{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#edf0f4;color:#536174}.rail-add{width:100%;margin-top:13px}.settings{padding:0;overflow:hidden}.settings-head{display:flex;justify-content:space-between;align-items:center;padding:20px 22px;border-bottom:1px solid var(--fn-border)}.title-line{display:flex;align-items:center;gap:8px}.settings h2{margin:0;font-size:20px}.settings-head p{margin:6px 0 0;color:var(--fn-muted);font-size:13px}.head-actions{display:flex;gap:8px}.settings :deep(.tabs){margin:0;padding:0 22px}.settings :deep(.tabs) button{border:0;background:transparent;padding:14px 1px 12px;color:var(--fn-muted);font:inherit}.settings :deep(.tabs) button.active{color:var(--fn-primary);border-bottom:2px solid var(--fn-primary);font-weight:600}.form-area{display:grid;gap:17px;padding:4px 64px 28px;min-height:430px}.switch-row,.secret{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:10px 0}.switch-row>div,.secret>div{display:grid;gap:5px}.switch-row strong,.secret strong{font-size:15px}.switch-row p,.secret p{margin:0;color:var(--fn-muted);font-size:13px;line-height:1.45}.switch-row.disabled{opacity:.5}.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.save-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 22px;border-top:1px solid var(--fn-border);background:#fafbfd;min-height:66px}.save-bar>div{display:flex;gap:8px}.notice{margin:0;color:#16803c;font-size:13px}.dialog-form{display:grid;gap:14px}.compact{padding:0}.error{color:#c43226}@media(max-width:900px){.profile-workspace{grid-template-columns:1fr}.form-area{padding:4px 24px 28px}.profile-rail{max-height:none}.settings-head{align-items:flex-start;gap:12px;flex-direction:column}.two{grid-template-columns:1fr}}
.profile-workspace > *, .settings-head > div, .form-area > * { min-width: 0; }
.profile-row strong, .settings-head, .form-area, .save-bar { overflow-wrap: anywhere; }
.title-line, .head-actions, .save-bar, .save-bar > div { flex-wrap: wrap; }
@media (max-width: 600px) {
  .form-area { min-height: 0; padding: 4px 16px 24px; }
  .settings-head, .save-bar { padding-left: 16px; padding-right: 16px; }
}
</style>
