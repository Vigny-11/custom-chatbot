<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { cloneData } from '../services/clone';
import { companionInitial, primaryCharacterAvatar, primaryCharacterName } from '../services/display';
import { getRuntime, runtimeId, saveRuntime } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { ChatMessage, CompanionRuntime, CompanionSystem, PokeInteraction, ReplyRule, ReplyTemplate } from '../types';

const props = defineProps<{
  systems: CompanionSystem[];
  selectedId: string;
}>();

const emit = defineEmits<{
  changed: [message?: string];
  selectSystem: [id: string];
  create: [];
  back: [];
}>();

const chosenSystemId = ref(props.selectedId);
const selectedCharacterId = ref('');
const input = ref('');
const runtime = ref<CompanionRuntime>();

const system = computed(() => props.systems.find((item) => item.id === chosenSystemId.value));
const selectedCharacter = computed(() =>
  system.value?.characters.find((character) => character.id === selectedCharacterId.value) ?? system.value?.characters[0],
);
const messages = computed(() => runtime.value?.messages ?? []);
const affinity = computed(() => runtime.value?.affinity ?? 0);
const currentAffinityLevel = computed(() =>
  system.value?.affinityLevels.find((level) => affinity.value >= level.min && affinity.value <= level.max),
);
const needsCharacterChoice = computed(() => Boolean(system.value && system.value.characters.length > 1 && !selectedCharacterId.value));

watch(
  () => props.selectedId,
  (id) => {
    chosenSystemId.value = id;
  },
);

watch(
  () => chosenSystemId.value,
  async (id) => {
    emit('selectSystem', id);
    selectedCharacterId.value = system.value?.characters.length === 1 ? system.value.characters[0].id : '';
    await loadRuntime();
  },
);

watch(selectedCharacterId, loadRuntime);

onMounted(async () => {
  if (!chosenSystemId.value && props.systems[0]) chosenSystemId.value = props.systems[0].id;
  selectedCharacterId.value = system.value?.characters.length === 1 ? system.value.characters[0].id : '';
  await loadRuntime();
});

async function chooseSystem(id: string) {
  chosenSystemId.value = id;
}

async function chooseCharacter(id: string) {
  selectedCharacterId.value = id;
}

async function loadRuntime() {
  if (!system.value || !selectedCharacter.value) {
    runtime.value = undefined;
    return;
  }

  const existing = await getRuntime(system.value.id, selectedCharacter.value.id);
  runtime.value =
    existing ??
    {
      id: runtimeId(system.value.id, selectedCharacter.value.id),
      systemId: system.value.id,
      characterId: selectedCharacter.value.id,
      affinity: 0,
      messages: [],
      updatedAt: nowIso(),
    };
}

async function persistRuntime(message = '聊天记录已保存。') {
  if (!runtime.value) return;
  runtime.value.updatedAt = nowIso();
  await saveRuntime(cloneData(runtime.value));
  emit('changed', message);
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function termsFrom(value: string): string[] {
  return normalize(value)
    .split(/[\s,，。；;：:、|]+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2);
}

function textMatches(source: string, query: string): boolean {
  const cleanSource = normalize(source);
  const cleanQuery = normalize(query);
  if (!cleanSource || !cleanQuery) return false;
  if (cleanSource.includes(cleanQuery) || cleanQuery.includes(cleanSource)) return true;
  return termsFrom(query).some((term) => cleanSource.includes(term));
}

function matchedRules(text: string): ReplyRule[] {
  return (
    system.value?.replyRules.filter((rule) =>
      [rule.name, rule.trigger, rule.guidance].some((value) => textMatches(value, text)),
    ) ?? []
  );
}

function replyMatchesRule(reply: ReplyTemplate, rule: ReplyRule): boolean {
  const replyText = [reply.title, reply.body, reply.tags.join(' ')].join(' ');
  return [rule.name, rule.trigger, rule.guidance].some((value) => textMatches(replyText, value));
}

function pickRandom<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}

function chooseReply(text: string): string {
  const library = system.value?.replyLibrary ?? [];
  if (library.length === 0) return '我收到啦。';

  const rules = matchedRules(text);
  const candidates =
    rules.length > 0
      ? library.filter((reply) => rules.some((rule) => replyMatchesRule(reply, rule)) || textMatches(reply.body, text))
      : library.filter((reply) =>
          [reply.title, reply.body, reply.tags.join(' ')].some((value) => textMatches(value, text)),
        );

  return (pickRandom(candidates.length > 0 ? candidates : library) ?? library[0]).body;
}

function appendMessage(role: ChatMessage['role'], content: string): ChatMessage {
  if (!system.value || !selectedCharacter.value) throw new Error('请先选择角色');
  return {
    id: createId('message'),
    systemId: system.value.id,
    characterId: selectedCharacter.value.id,
    role,
    content,
    createdAt: nowIso(),
  };
}

async function sendMessage() {
  const text = input.value.trim();
  if (!text || !runtime.value) return;

  runtime.value.messages.push(appendMessage('user', text));
  runtime.value.messages.push(appendMessage('companion', chooseReply(text)));
  runtime.value.affinity += 1;
  input.value = '';
  await persistRuntime('聊天已保存。');
}

async function poke() {
  if (!runtime.value || !system.value) return;
  const interaction = pickRandom<PokeInteraction>(system.value.pokeInteractions);
  if (!interaction) {
    runtime.value.messages.push(appendMessage('companion', '还没有设置戳一戳回应。'));
    await persistRuntime('互动已保存。');
    return;
  }

  runtime.value.messages.push(appendMessage('user', `戳一戳：${interaction.gesture}`));
  runtime.value.messages.push(appendMessage('companion', interaction.response));
  runtime.value.affinity += interaction.affinityDelta;
  await persistRuntime('戳一戳已保存。');
}
</script>

<template>
  <section class="chat-experience">
    <button class="chat-back" type="button" @click="$emit('back')">← 返回首页</button>
    <div v-if="systems.length === 0" class="chat-chooser">
      <h2>先创建一个陪伴</h2>
      <p>有了陪伴之后，就可以选择角色开始聊天。</p>
      <button class="primary" type="button" @click="$emit('create')">+ 创建新的陪伴</button>
    </div>

    <div v-else-if="!system" class="chat-chooser">
      <h2>选择聊天对象</h2>
      <div class="chat-choice-grid">
        <button v-for="item in systems" :key="item.id" type="button" @click="chooseSystem(item.id)">
          <img v-if="primaryCharacterAvatar(item)" :src="primaryCharacterAvatar(item)" :alt="primaryCharacterName(item)" />
          <span v-else class="avatar-placeholder">{{ companionInitial(item) }}</span>
          <strong>{{ primaryCharacterName(item) }}</strong>
          <small>所属陪伴：{{ item.name }}</small>
        </button>
      </div>
    </div>

    <div v-else-if="needsCharacterChoice" class="chat-chooser">
      <h2>选择要聊天的角色</h2>
      <p>所属陪伴：{{ system.name }}</p>
      <div class="chat-choice-grid">
        <button v-for="character in system.characters" :key="character.id" type="button" @click="chooseCharacter(character.id)">
          <img v-if="character.avatarUrl" :src="character.avatarUrl" :alt="character.name" />
          <span v-else class="avatar-placeholder">{{ character.name.slice(0, 1).toUpperCase() }}</span>
          <strong>{{ character.name }}</strong>
        </button>
      </div>
    </div>

    <div v-else class="chat-stage">
      <header class="chat-hero">
        <div class="chat-identity">
          <img v-if="selectedCharacter?.avatarUrl" :src="selectedCharacter.avatarUrl" :alt="selectedCharacter.name" />
          <div v-else class="avatar-placeholder">{{ selectedCharacter?.name.slice(0, 2).toUpperCase() ?? '伴' }}</div>
          <div>
            <p v-if="system">所属陪伴：{{ system.name }}</p>
            <h2>{{ selectedCharacter?.name ?? '未创建角色' }}</h2>
          </div>
        </div>
        <div class="chat-actions">
          <div class="affinity-pill">
            <span>好感</span>
            <strong>{{ affinity }}</strong>
            <small>{{ currentAffinityLevel?.name ?? '初见' }}</small>
          </div>
          <button type="button" @click="poke">戳一戳</button>
        </div>
      </header>

      <div class="chat-conversation">
        <div v-if="messages.length === 0" class="chat-empty">还没有聊天内容，发送第一句话开始吧。</div>
        <article v-for="message in messages" :key="message.id" class="message-row" :class="message.role">
          <div class="message-bubble">{{ message.content }}</div>
        </article>
      </div>

      <form class="chat-composer" @submit.prevent="sendMessage">
        <input v-model="input" placeholder="输入想说的话" />
        <button class="primary" type="submit">发送</button>
      </form>
    </div>
  </section>
</template>
