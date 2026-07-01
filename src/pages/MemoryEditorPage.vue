<script setup lang="ts">
import { reactive, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { CompanionSystem, Memory } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));
const categories: Array<NonNullable<Memory['category']>> = ['喜好', '讨厌', '重要日期', '称呼', '其他'];

watch(
  () => props.system,
  (system) => Object.assign(draft, cloneData(system)),
);

function addMemory() {
  draft.memories.push({
    id: createId('memory'),
    title: '新的记忆',
    content: '',
    category: '其他',
    importance: 3,
    updatedAt: nowIso(),
  });
}

function removeMemory(id: string) {
  const memory = draft.memories.find((item) => item.id === id);
  if (!memory) return;
  const confirmed = window.confirm(`确定删除「${memory.title || '未命名记忆'}」吗？`);
  if (!confirmed) return;
  const index = draft.memories.findIndex((item) => item.id === id);
  if (index >= 0) draft.memories.splice(index, 1);
}

async function persist() {
  const timestamp = nowIso();
  draft.updatedAt = timestamp;
  draft.memories = draft.memories.map((memory) => ({
    ...memory,
    category: memory.category ?? '其他',
    updatedAt: timestamp,
  }));
  await saveSystem(cloneData(draft));
  emit('changed', '记忆已保存。');
}
</script>

<template>
  <section class="page">
    <div class="section-heading">
      <div>
        <p class="eyebrow">记忆</p>
        <h3>记录角色应该记住的事</h3>
      </div>
      <div class="actions">
        <button type="button" @click="addMemory">添加记忆</button>
        <button class="primary" type="button" @click="persist">保存</button>
      </div>
    </div>

    <div v-if="!draft.memories.length" class="empty-state">
      <h3>还没有记忆</h3>
      <p>可以记录称呼、喜好、重要日期，之后聊天时更容易保持一致。</p>
      <button class="primary" type="button" @click="addMemory">添加记忆</button>
    </div>

    <div v-else class="reply-grid">
      <article v-for="memory in draft.memories" :key="memory.id" class="panel reply-card">
        <label>记忆标题<input v-model="memory.title" placeholder="例如：喜欢的称呼" /></label>
        <label>
          分类
          <select v-model="memory.category">
            <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
          </select>
        </label>
        <label>记忆内容<textarea v-model="memory.content" rows="5" placeholder="写下需要记住的内容" /></label>
        <button type="button" @click="removeMemory(memory.id)">删除</button>
      </article>
    </div>
  </section>
</template>
