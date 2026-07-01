<script setup lang="ts">
import { reactive, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { nowIso } from '../services/id';
import type { CompanionSystem, WorldSetting } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));

watch(
  () => props.system,
  (system) => Object.assign(draft, cloneData(system)),
);

function emptyWorldSetting(): WorldSetting {
  return {
    name: '',
    background: '',
    locations: '',
    rules: '',
    era: '',
    notes: '',
    updatedAt: nowIso(),
  };
}

function ensureWorldSetting() {
  if (!draft.worldSetting) draft.worldSetting = emptyWorldSetting();
}

async function persist() {
  ensureWorldSetting();
  const timestamp = nowIso();
  const setting = draft.worldSetting ?? emptyWorldSetting();
  draft.updatedAt = timestamp;
  draft.worldSetting = { ...setting, updatedAt: timestamp };
  await saveSystem(cloneData(draft));
  emit('changed', '世界设定已保存。');
}
</script>

<template>
  <section class="page">
    <div class="section-heading">
      <div>
        <p class="eyebrow">世界设定</p>
        <h3>写下这个陪伴生活的世界</h3>
      </div>
      <button class="primary" type="button" @click="persist">保存</button>
    </div>

    <div v-if="!draft.worldSetting" class="empty-state">
      <h3>还没有世界设定</h3>
      <p>你可以先写这个陪伴生活在哪个世界里。</p>
      <button class="primary" type="button" @click="ensureWorldSetting">开始填写</button>
    </div>

    <div v-else class="panel world-form">
      <label>世界名称<input v-model="draft.worldSetting.name" placeholder="例如：雾港城" /></label>
      <label>世界背景<textarea v-model="draft.worldSetting.background" rows="5" placeholder="这个世界是什么样的" /></label>
      <label>主要地点<textarea v-model="draft.worldSetting.locations" rows="4" placeholder="常出现的地点、房间、街区或场景" /></label>
      <label>重要规则<textarea v-model="draft.worldSetting.rules" rows="4" placeholder="这个世界里必须遵守的规则" /></label>
      <label>时间背景<input v-model="draft.worldSetting.era" placeholder="例如：近未来、现代、架空王国" /></label>
      <label>备注<textarea v-model="draft.worldSetting.notes" rows="3" placeholder="给自己看的补充说明" /></label>
    </div>
  </section>
</template>
