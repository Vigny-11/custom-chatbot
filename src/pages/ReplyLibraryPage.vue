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

function addReply(title = '新的聊天内容', tags: string[] = []) {
  draft.replyLibrary.push({ id: createId('reply'), title, body: '', tags });
}

function removeReply(id: string) {
  const index = draft.replyLibrary.findIndex((reply) => reply.id === id);
  if (index >= 0) draft.replyLibrary.splice(index, 1);
}

function tagText(tags: string[]) {
  return tags.join(', ');
}

function setTags(id: string, value: string) {
  const reply = draft.replyLibrary.find((item) => item.id === id);
  if (reply) reply.tags = value.split(',').map((tag) => tag.trim()).filter(Boolean);
}

async function persist() {
  draft.updatedAt = nowIso();
  await saveSystem(cloneData(draft));
  emit('changed', '聊天内容已保存。');
}
</script>

<template>
  <section class="page">
    <div class="section-heading">
      <div>
        <p class="eyebrow">聊天内容</p>
        <h3>角色可以说的话</h3>
      </div>
      <div class="actions">
        <button type="button" @click="addReply('新的问候', ['问候'])">添加问候</button>
        <button type="button" @click="addReply('新的关键词回应', ['关键词'])">添加关键词回应</button>
        <button type="button" @click="addReply('新的随机回应', ['随机'])">添加随机回应</button>
        <button class="primary" type="button" @click="persist">保存</button>
      </div>
    </div>

    <div class="conversation-groups">
      <article class="panel intro-panel">
        <h4>问候</h4>
        <p>适合开场、久别重逢或轻松打招呼。</p>
      </article>
      <article class="panel intro-panel">
        <h4>关键词回应</h4>
        <p>当用户聊到相近内容时，系统会优先挑选相关回应。</p>
      </article>
      <article class="panel intro-panel">
        <h4>随机回应</h4>
        <p>没有明确匹配时，也能让聊天保持自然。</p>
      </article>
    </div>

    <div class="reply-grid">
      <article v-for="reply in draft.replyLibrary" :key="reply.id" class="panel reply-card">
        <label>标题<input v-model="reply.title" /></label>
        <label>内容<textarea v-model="reply.body" rows="5" /></label>
        <label>标签<input :value="tagText(reply.tags)" @input="setTags(reply.id, ($event.target as HTMLInputElement).value)" /></label>
        <button type="button" @click="removeReply(reply.id)">删除</button>
      </article>
    </div>
  </section>
</template>
