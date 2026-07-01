<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { cloneData } from '../services/clone';
import { exportBackup, getSyncSettings, importBackup, saveSyncSettings } from '../services/db';
import { downloadRemoteData, testConnection, uploadLocalData } from '../services/sync';
import type { AppBackup, SyncSettings } from '../types';

const emit = defineEmits<{
  changed: [message?: string];
  startTutorial: [];
}>();

const settings = reactive<SyncSettings>({ serverUrl: '', token: '' });
const status = ref('这里管理整个应用的数据。没有服务器也可以正常使用。');
const fileInput = ref<HTMLInputElement>();

onMounted(async () => {
  Object.assign(settings, await getSyncSettings());
});

async function saveSettings() {
  await saveSyncSettings(cloneData(settings));
  status.value = settings.serverUrl ? '服务器设置已保存，会应用到所有陪伴。' : '未填写服务器，将继续离线使用。';
  emit('changed', status.value);
}

async function run(action: () => Promise<string>) {
  try {
    await saveSettings();
    status.value = await action();
    emit('changed', status.value);
  } catch (error) {
    status.value = error instanceof Error ? error.message : '操作失败';
  }
}

async function exportJson() {
  const backup = await exportBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `陪伴工坊数据-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importJson(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const backup = JSON.parse(await file.text()) as AppBackup;
  const report = await importBackup(backup);
  status.value = `已导入数据。更新 ${report.acceptedRemote.length} 项，保留本机 ${report.keptLocal.length} 项。`;
  emit('changed', status.value);
}
</script>

<template>
  <section class="sync-page">
    <div class="page-header">
      <div>
        <p class="eyebrow">数据同步</p>
        <h2>备份整个陪伴工坊。</h2>
        <p>服务器设置是全局的，会应用到每一个陪伴。没有服务器时，应用仍然可以完整离线使用。</p>
      </div>
    </div>

    <div class="sync-grid">
      <form class="panel" @submit.prevent="saveSettings">
        <div class="section-heading">
          <div>
            <p class="eyebrow">云端同步</p>
            <h3>自定义服务器</h3>
          </div>
          <button class="primary" type="submit">保存</button>
        </div>
        <label>服务器地址<input v-model="settings.serverUrl" placeholder="有自己的服务器时填写" /></label>
        <label>访问令牌<input v-model="settings.token" type="password" placeholder="可选" /></label>
        <div class="actions">
          <button type="button" @click="run(() => testConnection(settings))">检查服务器</button>
          <button type="button" @click="run(() => uploadLocalData(settings))">上传到云端</button>
          <button type="button" @click="run(() => downloadRemoteData(settings))">下载云端数据</button>
        </div>
        <p class="status-line">{{ status }}</p>
      </form>

      <div class="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">本地备份</p>
            <h3>导入与导出</h3>
          </div>
        </div>
        <div class="backup-actions">
          <button type="button" @click="exportJson">导出数据</button>
          <button type="button" @click="fileInput?.click()">导入数据</button>
          <button type="button" @click="$emit('startTutorial')">重新查看教程</button>
        </div>
        <input ref="fileInput" class="hidden-input" type="file" accept="application/json" @change="importJson" />
      </div>
    </div>
  </section>
</template>
