<script setup lang="ts">
import { reactive, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { CompanionSystem, StoryChapter } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));

watch(
  () => props.system,
  (system) => Object.assign(draft, cloneData(system)),
);

function stories(): StoryChapter[] {
  if (!draft.stories) draft.stories = [];
  return draft.stories;
}

function addStory() {
  stories().push({
    id: createId('story'),
    title: '新的剧情',
    content: '',
    trigger: '',
    notes: '',
    updatedAt: nowIso(),
  });
}

function removeStory(id: string) {
  const story = stories().find((item) => item.id === id);
  if (!story) return;
  const confirmed = window.confirm(`确定删除「${story.title || '未命名剧情'}」吗？`);
  if (!confirmed) return;
  const index = stories().findIndex((item) => item.id === id);
  if (index >= 0) stories().splice(index, 1);
}

async function persist() {
  const timestamp = nowIso();
  draft.updatedAt = timestamp;
  draft.stories = stories().map((story) => ({ ...story, updatedAt: timestamp }));
  await saveSystem(cloneData(draft));
  emit('changed', '剧情已保存。');
}
</script>

<template>
  <section class="page">
    <div class="section-heading">
      <div>
        <p class="eyebrow">剧情</p>
        <h3>写下角色会经历的故事</h3>
      </div>
      <div class="actions">
        <button type="button" @click="addStory">添加剧情</button>
        <button class="primary" type="button" @click="persist">保存</button>
      </div>
    </div>

    <div v-if="!stories().length" class="empty-state">
      <h3>还没有剧情</h3>
      <p>你可以先写一个开场故事，之后再补充不同选择带来的分支。</p>
      <button class="primary" type="button" @click="addStory">添加剧情</button>
    </div>

    <div v-else class="reply-grid">
      <article v-for="story in stories()" :key="story.id" class="panel reply-card">
        <label>剧情标题<input v-model="story.title" placeholder="例如：初次相遇" /></label>
        <label>剧情内容<textarea v-model="story.content" rows="7" placeholder="写下这段剧情里发生了什么" /></label>
        <label>触发条件（可选）<input v-model="story.trigger" placeholder="例如：第一次打开聊天时" /></label>
        <label>备注（可选）<textarea v-model="story.notes" rows="3" placeholder="给自己看的补充说明" /></label>
        <button type="button" @click="removeStory(story.id)">删除</button>
      </article>
    </div>
  </section>
</template>
