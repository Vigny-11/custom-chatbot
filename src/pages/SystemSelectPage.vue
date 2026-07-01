<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { companionInitial, primaryCharacterAvatar, primaryCharacterName } from '../services/display';
import type { CompanionSystem } from '../types';

defineProps<{ systems: CompanionSystem[] }>();

const emit = defineEmits<{
  create: [];
  chat: [id: string];
  edit: [id: string];
  duplicate: [id: string];
  export: [id: string];
  delete: [id: string];
  cover: [id: string];
}>();

const openMenuId = ref('');
const menuPosition = ref({ top: 0, left: 0 });
const menuRef = ref<HTMLElement>();
const triggerRef = ref<HTMLElement>();

const menuStyle = computed(() => ({
  top: `${menuPosition.value.top}px`,
  left: `${menuPosition.value.left}px`,
}));

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

async function openMenu(event: MouseEvent, systemId: string) {
  const trigger = event.currentTarget as HTMLElement;
  triggerRef.value = trigger;

  if (openMenuId.value === systemId) {
    openMenuId.value = '';
    return;
  }

  openMenuId.value = systemId;

  const rect = trigger.getBoundingClientRect();
  const gap = 8;
  const menuWidth = 176;
  const menuHeight = 224;
  const left = Math.min(Math.max(gap, rect.right - menuWidth), window.innerWidth - menuWidth - gap);
  const shouldOpenUpward = rect.bottom + gap + menuHeight > window.innerHeight;
  const top = shouldOpenUpward
    ? Math.max(gap, rect.top - menuHeight - gap)
    : Math.min(rect.bottom + gap, window.innerHeight - menuHeight - gap);

  menuPosition.value = { top, left };
  await nextTick();
}

function closeMenu() {
  openMenuId.value = '';
}

function handleMenuAction(action: 'edit' | 'duplicate' | 'export' | 'cover' | 'delete', systemId: string) {
  switch (action) {
    case 'edit':
      emit('edit', systemId);
      break;
    case 'duplicate':
      emit('duplicate', systemId);
      break;
    case 'export':
      emit('export', systemId);
      break;
    case 'cover':
      emit('cover', systemId);
      break;
    case 'delete':
      emit('delete', systemId);
      break;
  }
  closeMenu();
}

function handleDocumentPointerDown(event: PointerEvent) {
  if (!openMenuId.value) return;
  const target = event.target as Node;
  if (menuRef.value?.contains(target) || triggerRef.value?.contains(target)) return;
  closeMenu();
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenu();
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
  document.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  document.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <section class="companions-page">
    <div class="page-header">
      <div>
        <p class="eyebrow">我的陪伴</p>
        <h2>每个角色都是一个独立的小世界。</h2>
      </div>
      <button class="primary" type="button" @click="$emit('create')">+ 创建新的陪伴</button>
    </div>

    <div v-if="systems.length === 0" class="empty-state">
      <h3>你还没有创建陪伴</h3>
      <p>先创建一个陪伴，再添加角色、聊天内容和互动方式。</p>
      <button class="primary" type="button" @click="$emit('create')">+ 创建新的陪伴</button>
    </div>

    <div v-else class="companion-grid">
      <article v-for="system in systems" :key="system.id" class="companion-card">
        <div class="cover">
          <img v-if="primaryCharacterAvatar(system)" :src="primaryCharacterAvatar(system)" :alt="primaryCharacterName(system)" />
          <div class="cover-shade"></div>
          <div class="card-menu">
            <button type="button" aria-label="更多" @click="openMenu($event, system.id)">⋮</button>
          </div>
        </div>

        <div class="companion-body">
          <div class="avatar-ring">
            <img v-if="primaryCharacterAvatar(system)" :src="primaryCharacterAvatar(system)" :alt="primaryCharacterName(system)" />
            <span v-else>{{ companionInitial(system) }}</span>
          </div>
          <h3 class="companion-title">{{ primaryCharacterName(system) }}</h3>
          <small class="muted-line">所属陪伴：{{ system.name }}</small>
          <p>{{ system.description }}</p>
          <div class="card-meta">
            <span>{{ system.characters.length }} 个角色</span>
            <span>更新于 {{ formatDate(system.updatedAt) }}</span>
          </div>
          <div class="actions">
            <button class="primary" type="button" @click="$emit('chat', system.id)">开始聊天</button>
            <button type="button" @click="$emit('edit', system.id)">进入编辑</button>
          </div>
        </div>
      </article>
    </div>

    <Teleport to="body">
      <div v-if="openMenuId" ref="menuRef" class="menu-popover floating-menu-popover" :style="menuStyle">
        <button type="button" @click="handleMenuAction('edit', openMenuId)">编辑信息</button>
        <button type="button" @click="handleMenuAction('duplicate', openMenuId)">复制陪伴</button>
        <button type="button" @click="handleMenuAction('export', openMenuId)">导出陪伴</button>
        <button type="button" @click="handleMenuAction('cover', openMenuId)">更换封面</button>
        <hr />
        <button class="danger" type="button" @click="handleMenuAction('delete', openMenuId)">删除陪伴</button>
      </div>
    </Teleport>
  </section>
</template>
