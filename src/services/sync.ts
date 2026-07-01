import type { AppBackup, SyncSettings } from '../types';
import { exportBackup, mergeRuntimesByUpdatedAt, mergeSystemsByUpdatedAt } from './db';

function buildUrl(serverUrl: string, path: string): string {
  return `${serverUrl.replace(/\/+$/, '')}${path}`;
}

function authHeaders(token: string): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function testConnection(settings: SyncSettings): Promise<string> {
  if (!settings.serverUrl) throw new Error('请先填写服务器地址。');
  const response = await fetch(buildUrl(settings.serverUrl, '/health'), {
    headers: authHeaders(settings.token),
  });
  if (!response.ok) throw new Error(`服务器检查失败：${response.status}`);
  return '服务器可以连接。';
}

export async function uploadLocalData(settings: SyncSettings): Promise<string> {
  if (!settings.serverUrl) throw new Error('请先填写服务器地址。');
  const backup = await exportBackup();
  const response = await fetch(buildUrl(settings.serverUrl, '/sync/upload'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(settings.token),
    },
    body: JSON.stringify(backup),
  });
  if (!response.ok) throw new Error(`上传失败：${response.status}`);
  return '已上传到云端。';
}

export async function downloadRemoteData(settings: SyncSettings): Promise<string> {
  if (!settings.serverUrl) throw new Error('请先填写服务器地址。');
  const response = await fetch(buildUrl(settings.serverUrl, '/sync/download'), {
    headers: authHeaders(settings.token),
  });
  if (!response.ok) throw new Error(`下载失败：${response.status}`);
  const backup = (await response.json()) as AppBackup;
  if (backup.runtimes) {
    await mergeRuntimesByUpdatedAt(backup.runtimes);
  }
  const report = await mergeSystemsByUpdatedAt(backup.systems);
  return `已下载云端数据。更新 ${report.acceptedRemote.length} 项，保留本机 ${report.keptLocal.length} 项。`;
}
