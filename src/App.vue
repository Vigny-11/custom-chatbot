<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import OnboardingTutorial from './components/OnboardingTutorial.vue';
import HomePage from './pages/DashboardPage.vue';
import CompanionLibraryPage from './pages/SystemSelectPage.vue';
import CompanionWorkspacePage from './pages/SystemEditorPage.vue';
import CompanionChatPage from './pages/CompanionChatPage.vue';
import SettingsPage from './pages/SettingsPage.vue';
import { cloneData } from './services/clone';
import { createDefaultSystem } from './services/defaults';
import { createId, nowIso } from './services/id';
import { deleteSystem, getRuntimes, getSystems, saveRuntime, saveSystem } from './services/db';
import type { Character, CompanionRuntime, CompanionSystem, Page, WorkspaceTab } from './types';

const TUTORIAL_KEY = 'companion-workshop-tutorial-done';

const page = ref<Page>('home');
const systems = ref<CompanionSystem[]>([]);
const selectedId = ref('');
const status = ref('所有内容都会保存在这台设备中。');
const sidebarOpen = ref(false);
const tutorialOpen = ref(false);
const tutorialStep = ref(0);
const workspaceTab = ref<WorkspaceTab>('roles');

const selectedSystem = computed(() => systems.value.find((system) => system.id === selectedId.value));
const isGlobalPage = computed(() => page.value !== 'workspace' && page.value !== 'chat');
const sortedSystems = computed(() =>
  [...systems.value].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
);
const latestSystem = computed(() => sortedSystems.value[0]);
const navItems: Array<{ page: Page; label: string; icon: string }> = [
  { page: 'home', label: '首页', icon: '🏠' },
  { page: 'companions', label: '我的陪伴', icon: '❤️' },
  { page: 'chat', label: '开始聊天', icon: '💬' },
  { page: 'sync', label: '数据同步', icon: '☁' },
];

function normalizeLegacyCharacter(character: Character): Character {
  const next = { ...character };
  const characterNames: Record<string, string> = {
    Mira: '米拉',
    'New Character': '新角色',
    Character: '角色',
  };

  if (characterNames[next.name]) next.name = characterNames[next.name];
  if (next.description === 'Warm, attentive, and remembers the little things you care about.') {
    next.description = '温暖细致，会记得你在意的小事。';
  }
  if (next.personality === 'Curious, steady, and playful, with a natural conversational tone.') {
    next.personality = '好奇、稳定、轻松，会用自然的语气陪你聊天。';
  }
  return next;
}

function replaceLegacyText(value: string): string {
  const replacements: Record<string, string> = {
    New: '初识',
    'Tap shoulder': '轻轻拍肩',
    'I am here with you. Want to keep going, slow down, or change tracks?':
      '我在这里陪着你。想继续说、慢一点，还是换个方向都可以。',
    'Turns toward the user with a small smile and asks what they need.':
      '角色带着浅浅的笑意看向你，轻声问你现在需要什么。',
    'Warm check-in': '温和确认',
    'Soft hello': '轻松问候',
    Support: '支持',
    Check: '确认',
    Greeting: '问候',
    Daily: '日常',
    'Respect boundaries': '尊重边界',
    'User asks to stop, pause, or change topic': '用户表示停止、暂停或更换话题',
    'Follow the user into the new direction without adding pressure.': '顺着新的方向继续，不施加压力。',
  };

  return replacements[value] ?? value;
}

function normalizeLegacySystem(system: CompanionSystem): { system: CompanionSystem; changed: boolean } {
  const next = cloneData(system);
  let changed = false;
  const nameMatch = /^Companion System (\d+)$/.exec(next.name);

  if (nameMatch) {
    next.name = `我的陪伴 ${nameMatch[1]}`;
    changed = true;
  }
  if (next.name === 'New System' || next.name === 'Create Companion') {
    next.name = '新的陪伴';
    changed = true;
  }
  if (next.description === 'A local-first companion framework with characters, rules, events, and memories.') {
    next.description = '一个保存在本地的陪伴系统，可以自由创建角色、聊天内容、互动方式和记忆。';
    changed = true;
  }

  const characters = next.characters.map(normalizeLegacyCharacter);
  if (JSON.stringify(characters) !== JSON.stringify(next.characters)) {
    next.characters = characters;
    changed = true;
  }

  next.replyRules = next.replyRules.map((rule) => ({
    ...rule,
    name: replaceLegacyText(rule.name),
    trigger: replaceLegacyText(rule.trigger),
    guidance: replaceLegacyText(rule.guidance),
  }));
  next.replyLibrary = next.replyLibrary.map((reply) => ({
    ...reply,
    title: replaceLegacyText(reply.title),
    body: replaceLegacyText(reply.body),
    tags: reply.tags.map(replaceLegacyText),
  }));
  next.pokeInteractions = next.pokeInteractions.map((poke) => ({
    ...poke,
    gesture: replaceLegacyText(poke.gesture),
    response: replaceLegacyText(poke.response),
  }));
  next.affinityLevels = next.affinityLevels.map((level) => ({
    ...level,
    name: replaceLegacyText(level.name),
    notes: replaceLegacyText(level.notes),
  }));
  next.events = next.events.map((event) => ({
    ...event,
    title: replaceLegacyText(event.title),
    condition: replaceLegacyText(event.condition),
    result: replaceLegacyText(event.result),
  }));
  next.memories = next.memories.map((memory) => ({
    ...memory,
    title: replaceLegacyText(memory.title),
    content: replaceLegacyText(memory.content),
    category: memory.category ?? '其他',
  }));
  next.stories = (next.stories ?? []).map((story) => ({
    ...story,
    title: replaceLegacyText(story.title),
    content: replaceLegacyText(story.content),
    trigger: replaceLegacyText(story.trigger ?? ''),
    notes: replaceLegacyText(story.notes ?? ''),
  }));

  if (JSON.stringify(next) !== JSON.stringify(system)) changed = true;

  next.updatedAt = changed ? nowIso() : next.updatedAt;
  return { system: next, changed };
}

function normalizeLegacyRuntime(runtime: CompanionRuntime): { runtime: CompanionRuntime; changed: boolean } {
  const next = cloneData(runtime);
  next.messages = next.messages.map((message) => ({
    ...message,
    content: replaceLegacyText(message.content).replace('戳一戳：Tap shoulder', '戳一戳：轻轻拍肩'),
  }));
  const changed = JSON.stringify(next.messages) !== JSON.stringify(runtime.messages);
  next.updatedAt = changed ? nowIso() : next.updatedAt;
  return { runtime: next, changed };
}

async function refresh() {
  const loaded = await getSystems();
  const normalized = await Promise.all(
    loaded.map(async (system) => {
      const result = normalizeLegacySystem(system);
      if (result.changed) await saveSystem(result.system);
      return result.system;
    }),
  );

  systems.value = normalized;
  if (!selectedId.value && systems.value[0]) selectedId.value = systems.value[0].id;
  if (selectedId.value && !systems.value.some((system) => system.id === selectedId.value)) {
    selectedId.value = systems.value[0]?.id ?? '';
  }

  const runtimes = await getRuntimes();
  await Promise.all(
    runtimes.map(async (runtime) => {
      const result = normalizeLegacyRuntime(runtime);
      if (result.changed) await saveRuntime(result.runtime);
    }),
  );
}

function closeSidebar() {
  sidebarOpen.value = false;
}

function navigate(nextPage: Page) {
  page.value = nextPage;
  closeSidebar();
}

async function createSystem() {
  const system = createDefaultSystem(`我的陪伴 ${systems.value.length + 1}`);
  await saveSystem(system);
  await refresh();
  selectedId.value = system.id;
  page.value = 'workspace';
  workspaceTab.value = 'roles';
  status.value = '已创建新的陪伴。';
}

function openChat(systemId?: string) {
  if (systemId) selectedId.value = systemId;
  page.value = 'chat';
  status.value = '已进入聊天。';
  closeSidebar();
}

function enterWorkspace(systemId: string, tab: WorkspaceTab = 'roles') {
  selectedId.value = systemId;
  workspaceTab.value = tab;
  page.value = 'workspace';
  status.value = '正在编辑陪伴。';
  closeSidebar();
}

async function duplicateSystem(systemId: string) {
  const source = systems.value.find((system) => system.id === systemId);
  if (!source) return;
  const timestamp = nowIso();
  const copy = cloneData(source);
  copy.id = createId('system');
  copy.name = `${source.name} 副本`;
  copy.createdAt = timestamp;
  copy.updatedAt = timestamp;
  copy.characters = copy.characters.map((character) => ({
    ...character,
    id: createId('character'),
    updatedAt: timestamp,
  }));
  copy.themes = copy.themes.map((theme) => ({ ...theme, id: createId('theme') }));
  copy.replyRules = copy.replyRules.map((rule) => ({ ...rule, id: createId('rule') }));
  copy.replyLibrary = copy.replyLibrary.map((reply) => ({ ...reply, id: createId('reply') }));
  copy.pokeInteractions = copy.pokeInteractions.map((poke) => ({ ...poke, id: createId('poke') }));
  copy.events = copy.events.map((event) => ({ ...event, id: createId('event') }));
  copy.affinityLevels = copy.affinityLevels.map((level) => ({ ...level, id: createId('affinity') }));
  copy.memories = copy.memories.map((memory) => ({ ...memory, id: createId('memory'), updatedAt: timestamp }));
  copy.stories = (copy.stories ?? []).map((story) => ({ ...story, id: createId('story'), updatedAt: timestamp }));
  if (copy.worldSetting) copy.worldSetting = { ...copy.worldSetting, updatedAt: timestamp };
  await saveSystem(copy);
  await refresh();
  selectedId.value = copy.id;
  status.value = '已复制陪伴。';
}

function exportSystem(systemId: string) {
  const system = systems.value.find((item) => item.id === systemId);
  if (!system) return;
  const blob = new Blob([JSON.stringify(system, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${system.name}-陪伴.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  status.value = '已导出陪伴。';
}

async function removeSystem(systemId: string) {
  const system = systems.value.find((item) => item.id === systemId);
  if (!system) return;
  const confirmed = window.confirm(`确定删除「${system.name}」吗？这个操作无法撤销。`);
  if (!confirmed) return;
  await deleteSystem(systemId);
  await refresh();
  if (page.value === 'workspace') page.value = 'companions';
  status.value = '已删除陪伴。';
}

function coverSoon() {
  status.value = '更换封面即将推出。';
}

function startTutorial() {
  tutorialStep.value = 0;
  tutorialOpen.value = true;
}

function completeTutorial() {
  localStorage.setItem(TUTORIAL_KEY, 'true');
  tutorialOpen.value = false;
}

async function handleChanged(message = '已保存。') {
  await refresh();
  status.value = message;
}

onMounted(async () => {
  await refresh();
  if (localStorage.getItem(TUTORIAL_KEY) !== 'true') startTutorial();
});
</script>

<template>
  <button
    v-if="page !== 'workspace' && page !== 'chat'"
    class="menu-toggle"
    type="button"
    aria-label="打开菜单"
    @click="sidebarOpen = true"
  >
    ☰
  </button>
  <div v-if="sidebarOpen && page !== 'workspace' && page !== 'chat'" class="sidebar-backdrop" @click="closeSidebar"></div>

  <div
    class="product-shell"
    :class="{ 'sidebar-open': sidebarOpen, 'chat-mode': page === 'chat', 'workspace-mode': page === 'workspace' }"
  >
    <aside v-if="page !== 'workspace' && page !== 'chat'" class="sidebar">
      <div class="brand">
        <span class="brand-mark">伴</span>
        <div>
          <h1>陪伴工坊</h1>
          <p>陪伴创建平台</p>
        </div>
      </div>

      <nav class="nav" aria-label="主导航">
        <button
          v-for="item in navItems"
          :key="item.page"
          :class="{ active: page === item.page }"
          type="button"
          :data-tour="item.page === 'chat' ? 'chat-entry' : undefined"
          @click="navigate(item.page)"
        >
          <span>{{ item.icon }}</span>
          {{ item.label }}
        </button>
      </nav>

      <button class="primary create-sidebar" type="button" data-tour="create-companion" @click="createSystem">
        + 创建新的陪伴
      </button>
      <p class="sidebar-note">{{ status }}</p>
    </aside>

    <main class="content" :class="{ 'workspace-content': page === 'workspace', 'chat-content': page === 'chat' }">
      <header v-if="isGlobalPage" class="app-header">
        <div>
          <p class="eyebrow">陪伴创建平台</p>
          <h2>{{ navItems.find((item) => item.page === page)?.label }}</h2>
        </div>
        <button class="primary" type="button" data-tour="create-companion" @click="createSystem">
          + 创建新的陪伴
        </button>
      </header>

      <HomePage
        v-if="page === 'home'"
        :systems="systems"
        :latest-system="latestSystem"
        @create="createSystem"
        @open-chat="openChat"
        @open-workspace="enterWorkspace"
        @navigate="navigate"
      />

      <CompanionLibraryPage
        v-else-if="page === 'companions'"
        :systems="systems"
        @create="createSystem"
        @chat="openChat"
        @edit="enterWorkspace"
        @duplicate="duplicateSystem"
        @export="exportSystem"
        @delete="removeSystem"
        @cover="coverSoon"
      />

      <CompanionChatPage
        v-else-if="page === 'chat'"
        :systems="systems"
        :selected-id="selectedId"
        @select-system="selectedId = $event"
        @changed="handleChanged"
        @create="createSystem"
        @back="navigate('home')"
      />

      <SettingsPage v-else-if="page === 'sync'" @changed="handleChanged" @start-tutorial="startTutorial" />

      <CompanionWorkspacePage
        v-else-if="page === 'workspace' && selectedSystem"
        :system="selectedSystem"
        :tab="workspaceTab"
        @back="navigate('companions')"
        @chat="openChat"
        @change-tab="workspaceTab = $event"
        @changed="handleChanged"
      />

      <section v-else class="empty-state">
        <h3>你还没有创建陪伴</h3>
        <p>先创建一个新的陪伴，再开始编辑和聊天。</p>
        <button class="primary" type="button" @click="createSystem">+ 创建新的陪伴</button>
      </section>
    </main>
  </div>

  <OnboardingTutorial
    v-if="tutorialOpen"
    :step="tutorialStep"
    @next="tutorialStep += 1"
    @prev="tutorialStep -= 1"
    @skip="completeTutorial"
    @finish="completeTutorial"
  />
</template>
