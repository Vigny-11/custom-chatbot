<script setup lang="ts">
import CharacterEditorPage from './CharacterEditorPage.vue';
import MemoryEditorPage from './MemoryEditorPage.vue';
import PokePreviewPage from './PokePreviewPage.vue';
import ReplyLibraryPage from './ReplyLibraryPage.vue';
import StoryEditorPage from './StoryEditorPage.vue';
import WorldSettingPage from './WorldSettingPage.vue';
import { primaryCharacterAvatar, primaryCharacterName } from '../services/display';
import type { CompanionSystem, WorkspaceTab } from '../types';

defineProps<{
  system: CompanionSystem;
  tab: WorkspaceTab;
}>();

defineEmits<{
  back: [];
  chat: [id: string];
  changeTab: [tab: WorkspaceTab];
  changed: [message?: string];
}>();

const tabs: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'roles', label: '角色' },
  { id: 'interaction', label: '互动' },
  { id: 'conversation', label: '聊天内容' },
  { id: 'story', label: '剧情' },
  { id: 'memory', label: '记忆' },
  { id: 'world', label: '世界设定' },
];
</script>

<template>
  <section class="workspace-page">
    <header class="workspace-header">
      <button class="ghost" type="button" @click="$emit('back')">← 返回我的陪伴</button>
      <div class="workspace-title">
        <div class="workspace-avatar">
          <img v-if="primaryCharacterAvatar(system)" :src="primaryCharacterAvatar(system)" :alt="primaryCharacterName(system)" />
          <span v-else>伴</span>
        </div>
        <div>
          <p class="eyebrow">陪伴工作区</p>
          <h2>{{ primaryCharacterName(system) }}</h2>
          <p class="muted-line">所属陪伴：{{ system.name }}</p>
          <p>{{ system.description }}</p>
        </div>
      </div>
      <button class="primary" type="button" @click="$emit('chat', system.id)">开始聊天</button>
    </header>

    <nav class="workspace-tabs" aria-label="陪伴工作区标签">
      <button
        v-for="item in tabs"
        :key="item.id"
        :class="{ active: tab === item.id }"
        type="button"
        @click="$emit('changeTab', item.id)"
      >
        {{ item.label }}
      </button>
    </nav>

    <CharacterEditorPage v-if="tab === 'roles'" :system="system" @changed="$emit('changed', $event)" />
    <PokePreviewPage v-else-if="tab === 'interaction'" :system="system" @changed="$emit('changed', $event)" />
    <ReplyLibraryPage v-else-if="tab === 'conversation'" :system="system" @changed="$emit('changed', $event)" />
    <StoryEditorPage v-else-if="tab === 'story'" :system="system" @changed="$emit('changed', $event)" />
    <MemoryEditorPage v-else-if="tab === 'memory'" :system="system" @changed="$emit('changed', $event)" />
    <WorldSettingPage v-else :system="system" @changed="$emit('changed', $event)" />
  </section>
</template>
