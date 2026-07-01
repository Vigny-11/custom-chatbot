<script setup lang="ts">
import { reactive, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { CompanionSystem } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));

watch(
  () => props.system,
  (system) => Object.assign(draft, cloneData(system)),
);

function addRule() {
  draft.replyRules.push({ id: createId('rule'), name: '新的回复方式', trigger: '', guidance: '', priority: 5 });
}

function addAffinity() {
  draft.affinityLevels.push({ id: createId('affinity'), name: '新的好感阶段', min: 0, max: 10, notes: '' });
}

function removeFrom(items: { id: string }[], id: string) {
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) items.splice(index, 1);
}

async function persist() {
  draft.updatedAt = nowIso();
  await saveSystem(cloneData(draft));
  emit('changed', '回复设置已保存。');
}
</script>

<template>
  <section class="page">
    <div class="editor-grid">
      <div class="panel wide">
        <div class="section-heading">
          <div>
            <p class="eyebrow">回复设置</p>
            <h3>什么时候怎么回复</h3>
          </div>
          <button type="button" @click="addRule">添加回复方式</button>
        </div>
        <div v-for="rule in draft.replyRules" :key="rule.id" class="rule-row">
          <input v-model="rule.name" placeholder="名称" />
          <input v-model="rule.trigger" placeholder="用户说什么时触发" />
          <textarea v-model="rule.guidance" rows="2" placeholder="希望角色怎么回应" />
          <input v-model.number="rule.priority" type="number" min="1" max="99" />
          <button type="button" @click="removeFrom(draft.replyRules, rule.id)">删除</button>
        </div>
      </div>
      <div class="panel wide">
        <div class="section-heading">
          <h3>好感阶段</h3>
          <button type="button" @click="addAffinity">添加阶段</button>
        </div>
        <div v-for="level in draft.affinityLevels" :key="level.id" class="three-col">
          <input v-model="level.name" placeholder="阶段名称" />
          <input v-model.number="level.min" type="number" placeholder="从多少开始" />
          <input v-model.number="level.max" type="number" placeholder="到多少结束" />
          <input v-model="level.notes" placeholder="这个阶段的说明" />
          <button type="button" @click="removeFrom(draft.affinityLevels, level.id)">删除</button>
        </div>
      </div>
    </div>
    <button class="primary" type="button" @click="persist">保存</button>
  </section>
</template>
