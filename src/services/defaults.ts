import type { CompanionSystem } from '../types';
import { createId, nowIso } from './id';

// 新建陪伴时放入一组可直接体验的内容，帮助普通用户更快理解产品流程。
export function createDefaultSystem(name = '未命名陪伴'): CompanionSystem {
  const timestamp = nowIso();

  return {
    id: createId('system'),
    name,
    description: '一个属于你的本地陪伴，可以自己设计角色、聊天内容和互动方式。',
    createdAt: timestamp,
    updatedAt: timestamp,
    characters: [
      {
        id: createId('character'),
        name: '米拉',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=80',
        description: '温暖细致，会记得你在意的小事。',
        personality: '好奇、稳定、轻松，会用自然的语气陪你聊天。',
        updatedAt: timestamp,
      },
    ],
    themes: [
      {
        id: createId('theme'),
        name: '安静陪伴',
        description: '语气温和，节奏舒适，适合日常聊天和情绪支持。',
      },
    ],
    replyRules: [
      {
        id: createId('rule'),
        name: '尊重边界',
        trigger: '用户表示停止、暂停或更换话题',
        guidance: '顺着新的方向继续，不施加压力。',
        priority: 1,
      },
    ],
    replyLibrary: [
      {
        id: createId('reply'),
        title: '温和确认',
        body: '我在这里陪着你。想继续说、慢一点，还是换个方向都可以。',
        tags: ['支持', '确认'],
      },
      {
        id: createId('reply'),
        title: '轻松问候',
        body: '今天过得怎么样？我想听听你现在最在意的事。',
        tags: ['问候', '日常'],
      },
    ],
    pokeInteractions: [
      {
        id: createId('poke'),
        gesture: '轻轻戳一下',
        response: '米拉笑着看向你，轻声问：现在想聊点什么？',
        affinityDelta: 1,
      },
    ],
    events: [
      {
        id: createId('event'),
        title: '第一周纪念',
        condition: '创建后的第七天',
        result: '解锁更温暖的问候和一次回顾提醒。',
      },
    ],
    affinityLevels: [
      {
        id: createId('affinity'),
        name: '初识',
        min: 0,
        max: 19,
        notes: '礼貌、细心，仍在熟悉你的偏好。',
      },
      {
        id: createId('affinity'),
        name: '信任',
        min: 20,
        max: 80,
        notes: '语气更熟悉，也会更自然地回应你的习惯。',
      },
    ],
    memories: [
      {
        id: createId('memory'),
        title: '喜欢的交流方式',
        content: '用户喜欢直接一点的回答，同时希望保留温暖感。',
        category: '喜好',
        importance: 4,
        updatedAt: timestamp,
      },
    ],
    stories: [],
    worldSetting: undefined,
  };
}
