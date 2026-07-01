<script setup lang="ts">
import { reactive, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { Character, CompanionSystem } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));
const avatarErrors = reactive<Record<string, string>>({});

const allowedImageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const maxAvatarSize = 5 * 1024 * 1024;

watch(
  () => props.system,
  (system) => Object.assign(draft, cloneData(system)),
);

function addCharacter() {
  draft.characters.push({
    id: createId('character'),
    name: '新角色',
    avatarUrl: '',
    description: '',
    personality: '',
    updatedAt: nowIso(),
  });
}

function duplicateCharacter(character: Character) {
  draft.characters.push({
    ...cloneData(character),
    id: createId('character'),
    name: `${character.name} 副本`,
    updatedAt: nowIso(),
  });
}

function setDefault(id: string) {
  const index = draft.characters.findIndex((character) => character.id === id);
  if (index > 0) {
    const [character] = draft.characters.splice(index, 1);
    draft.characters.unshift(character);
  }
}

function exportCharacter(character: Character) {
  const blob = new Blob([JSON.stringify(character, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${character.name}-角色.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function removeCharacter(id: string) {
  const index = draft.characters.findIndex((character) => character.id === id);
  if (index >= 0) draft.characters.splice(index, 1);
  delete avatarErrors[id];
}

function handleAvatarUpload(character: Character, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  if (!allowedImageTypes.includes(file.type) || file.size > maxAvatarSize) {
    avatarErrors[character.id] = '请选择 5MB 以内的图片文件';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    character.avatarUrl = String(reader.result ?? '');
    character.updatedAt = nowIso();
    avatarErrors[character.id] = '';
  };
  reader.onerror = () => {
    avatarErrors[character.id] = '请选择 5MB 以内的图片文件';
  };
  reader.readAsDataURL(file);
}

function deleteAvatar(character: Character) {
  character.avatarUrl = '';
  character.updatedAt = nowIso();
  avatarErrors[character.id] = '';
}

async function persist() {
  const timestamp = nowIso();
  draft.updatedAt = timestamp;
  draft.characters = draft.characters.map((character: Character) => ({ ...character, updatedAt: timestamp }));
  await saveSystem(cloneData(draft));
  emit('changed', '角色已保存。');
}
</script>

<template>
  <section class="page">
    <div class="section-heading">
      <div>
        <p class="eyebrow">角色</p>
        <h3>陪伴里会出现的人</h3>
      </div>
      <div class="actions">
        <button type="button" @click="addCharacter">添加角色</button>
        <button class="primary" type="button" @click="persist">保存</button>
      </div>
    </div>

    <div class="character-grid">
      <article v-for="(character, index) in draft.characters" :key="character.id" class="character-card panel">
        <div class="character-card-head">
          <img v-if="character.avatarUrl" :src="character.avatarUrl" :alt="character.name" />
          <div v-else class="avatar-placeholder">{{ character.name.slice(0, 1).toUpperCase() }}</div>
          <div>
            <h4>{{ character.name }}</h4>
            <span v-if="index === 0" class="badge">默认</span>
          </div>
          <div class="card-menu">
            <button type="button" aria-label="角色菜单">⋮</button>
            <div class="menu-popover">
              <button type="button">编辑角色</button>
              <button type="button" @click="duplicateCharacter(character)">复制角色</button>
              <button type="button" @click="setDefault(character.id)">设为默认角色</button>
              <button type="button" @click="exportCharacter(character)">导出角色</button>
              <hr />
              <button class="danger" type="button" @click="removeCharacter(character.id)">删除角色</button>
            </div>
          </div>
        </div>

        <label>名字<input v-model="character.name" /></label>

        <div class="avatar-upload">
          <p>预览头像</p>
          <div class="avatar-preview">
            <img v-if="character.avatarUrl" :src="character.avatarUrl" :alt="character.name" />
            <span v-else>{{ character.name.slice(0, 1).toUpperCase() }}</span>
          </div>
          <div class="actions">
            <label class="upload-button">
              {{ character.avatarUrl ? '更换头像' : '上传头像' }}
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                @change="handleAvatarUpload(character, $event)"
              />
            </label>
            <button v-if="character.avatarUrl" type="button" @click="deleteAvatar(character)">删除头像</button>
          </div>
          <small v-if="avatarErrors[character.id]" class="form-error">{{ avatarErrors[character.id] }}</small>
        </div>

        <label>一句话介绍<textarea v-model="character.description" rows="3" /></label>
        <label>性格和说话方式<textarea v-model="character.personality" rows="4" /></label>
      </article>
    </div>
  </section>
</template>
