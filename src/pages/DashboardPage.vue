<script setup lang="ts">
import { computed } from 'vue';
import { companionInitial, primaryCharacterAvatar, primaryCharacterName } from '../services/display';
import type { CompanionSystem, Page, WorkspaceTab } from '../types';

const props = defineProps<{
  systems: CompanionSystem[];
  latestSystem?: CompanionSystem;
}>();

defineEmits<{
  create: [];
  openChat: [id?: string];
  openWorkspace: [id: string, tab?: WorkspaceTab];
  navigate: [page: Page];
}>();

const recentSystems = computed(() =>
  [...props.systems].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 4),
);

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(new Date(value));
}
</script>

<template>
  <section class="home-page">
    <div class="hero-panel">
      <div>
        <p class="eyebrow">欢迎回来</p>
        <h2>创建一个会陪你聊天的角色世界。</h2>
        <p>先创建陪伴，再进入工作区添加角色、互动和聊天内容。所有数据都会优先保存在你的设备中。</p>
        <div class="hero-actions">
          <button class="primary large" type="button" @click="$emit('create')">+ 创建新的陪伴</button>
          <button type="button" @click="$emit('navigate', 'companions')">查看我的陪伴</button>
        </div>
      </div>
      <div class="hero-orbit" aria-hidden="true">
        <span>角色</span>
        <span>互动</span>
        <span>聊天</span>
      </div>
    </div>

    <div class="quick-grid">
      <article class="quick-card">
        <p>继续聊天</p>
        <h3>{{ latestSystem ? primaryCharacterName(latestSystem) : '还没有陪伴' }}</h3>
        <small v-if="latestSystem" class="muted-line">所属陪伴：{{ latestSystem.name }}</small>
        <button :disabled="!latestSystem" type="button" @click="$emit('openChat', latestSystem?.id)">打开聊天</button>
      </article>
      <article class="quick-card">
        <p>继续编辑</p>
        <h3>{{ latestSystem ? primaryCharacterName(latestSystem) : '先创建一个陪伴' }}</h3>
        <small v-if="latestSystem" class="muted-line">所属陪伴：{{ latestSystem.name }}</small>
        <button :disabled="!latestSystem" type="button" @click="latestSystem && $emit('openWorkspace', latestSystem.id)">
          进入工作区
        </button>
      </article>
      <article class="quick-card">
        <p>快速操作</p>
        <h3>从这里开始</h3>
        <button type="button" @click="$emit('create')">创建新的陪伴</button>
      </article>
    </div>

    <div class="section-heading">
      <div>
        <p class="eyebrow">最近陪伴</p>
        <h3>最近的陪伴</h3>
      </div>
      <button type="button" @click="$emit('navigate', 'companions')">全部查看</button>
    </div>

    <div v-if="recentSystems.length" class="recent-strip">
      <article v-for="system in recentSystems" :key="system.id" class="mini-companion">
        <div class="mini-cover">
          <img v-if="primaryCharacterAvatar(system)" :src="primaryCharacterAvatar(system)" :alt="primaryCharacterName(system)" />
          <span v-else>{{ companionInitial(system) }}</span>
        </div>
        <div>
          <h4>{{ primaryCharacterName(system) }}</h4>
          <small class="muted-line">所属陪伴：{{ system.name }}</small>
          <p>{{ system.description }}</p>
          <small>更新于 {{ formatDate(system.updatedAt) }}</small>
        </div>
        <div class="actions">
          <button type="button" @click="$emit('openChat', system.id)">继续聊天</button>
          <button type="button" @click="$emit('openWorkspace', system.id)">继续编辑</button>
        </div>
      </article>
    </div>

    <div v-else class="empty-state">
      <h3>还没有陪伴</h3>
      <p>创建第一个陪伴后，这里会显示最近编辑和聊天的入口。</p>
      <button class="primary" type="button" @click="$emit('create')">+ 创建新的陪伴</button>
    </div>

    <div class="activity-panel">
      <div>
        <p class="eyebrow">最近动态</p>
        <h3>最近动态</h3>
      </div>
      <p v-if="latestSystem">最近更新了「{{ primaryCharacterName(latestSystem) }}」，可以继续编辑角色或开始聊天。</p>
      <p v-else>创建陪伴后，最近的编辑和聊天记录会出现在这里。</p>
    </div>
  </section>
</template>
