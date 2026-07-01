<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { cloneData } from '../services/clone';
import { saveSystem } from '../services/db';
import { createId, nowIso } from '../services/id';
import type { CompanionSystem } from '../types';

const props = defineProps<{ system: CompanionSystem }>();
const emit = defineEmits<{ changed: [message?: string] }>();
const draft = reactive<CompanionSystem>(cloneData(props.system));
const selectedPokeId = ref(draft.pokeInteractions[0]?.id ?? '');
const affinity = ref(10);

watch(
  () => props.system,
  (system) => {
    Object.assign(draft, cloneData(system));
    selectedPokeId.value = draft.pokeInteractions[0]?.id ?? '';
  },
);

const selectedPoke = computed(() => draft.pokeInteractions.find((poke) => poke.id === selectedPokeId.value));
const currentAffinity = computed(() =>
  draft.affinityLevels.find((level) => affinity.value >= level.min && affinity.value <= level.max),
);

function addPoke() {
  const poke = { id: createId('poke'), gesture: '轻轻戳一下', response: '', affinityDelta: 1 };
  draft.pokeInteractions.push(poke);
  selectedPokeId.value = poke.id;
}

function addAffinity() {
  draft.affinityLevels.push({ id: createId('affinity'), name: '新的关系阶段', min: 0, max: 10, notes: '' });
}

function addEvent() {
  draft.events.push({ id: createId('event'), title: '新的特别时刻', condition: '', result: '' });
}

function addRandomReply() {
  draft.replyRules.push({ id: createId('rule'), name: '随机回应', trigger: '平常聊天时', guidance: '自然轻松地回应', priority: 5 });
}

function removeFrom(items: { id: string }[], id: string) {
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) items.splice(index, 1);
}

function previewPoke() {
  if (selectedPoke.value) affinity.value += selectedPoke.value.affinityDelta;
}

async function persist() {
  draft.updatedAt = nowIso();
  await saveSystem(cloneData(draft));
  emit('changed', '互动已保存。');
}
</script>

<template>
  <section class="page">
    <div class="interaction-layout">
      <div class="panel interaction-main">
        <div class="section-heading">
          <div>
            <p class="eyebrow">互动</p>
            <h3>戳一戳</h3>
          </div>
          <button type="button" @click="addPoke">添加</button>
        </div>
        <div v-for="poke in draft.pokeInteractions" :key="poke.id" class="stacked-row">
          <input v-model="poke.gesture" placeholder="用户做了什么" @focus="selectedPokeId = poke.id" />
          <textarea v-model="poke.response" rows="2" placeholder="角色会怎么回应" />
          <label>好感变化<input v-model.number="poke.affinityDelta" type="number" /></label>
          <button type="button" @click="removeFrom(draft.pokeInteractions, poke.id)">删除</button>
        </div>
      </div>

      <div class="panel preview">
        <h3>体验看看</h3>
        <select v-model="selectedPokeId">
          <option v-for="poke in draft.pokeInteractions" :key="poke.id" :value="poke.id">{{ poke.gesture }}</option>
        </select>
        <div class="preview-character">
          <img v-if="draft.characters[0]?.avatarUrl" :src="draft.characters[0].avatarUrl" :alt="draft.characters[0].name" />
          <div>
            <strong>{{ draft.characters[0]?.name ?? '角色' }}</strong>
            <p>{{ selectedPoke?.response || '选择一个互动后，这里会看到回应。' }}</p>
          </div>
        </div>
        <label>当前好感<input v-model.number="affinity" type="range" min="0" max="100" /></label>
        <p class="affinity-label">{{ affinity }} · {{ currentAffinity?.name ?? '还没有对应阶段' }}</p>
        <button type="button" @click="previewPoke">体验看看</button>
      </div>

      <div class="panel wide">
        <div class="section-heading">
          <h3>关系成长</h3>
          <button type="button" @click="addAffinity">添加阶段</button>
        </div>
        <div v-for="level in draft.affinityLevels" :key="level.id" class="three-col">
          <input v-model="level.name" placeholder="阶段名称" />
          <input v-model.number="level.min" type="number" placeholder="从多少开始" />
          <input v-model.number="level.max" type="number" placeholder="到多少结束" />
          <input v-model="level.notes" placeholder="这个阶段的感觉" />
          <button type="button" @click="removeFrom(draft.affinityLevels, level.id)">删除</button>
        </div>
      </div>

      <div class="panel wide">
        <div class="section-heading">
          <h3>特别时刻</h3>
          <button type="button" @click="addEvent">添加</button>
        </div>
        <div v-for="event in draft.events" :key="event.id" class="three-col">
          <input v-model="event.title" placeholder="名称" />
          <input v-model="event.condition" placeholder="什么时候发生" />
          <input v-model="event.result" placeholder="发生后做什么" />
          <button type="button" @click="removeFrom(draft.events, event.id)">删除</button>
        </div>
      </div>

      <div class="panel wide">
        <div class="section-heading">
          <h3>随机回应</h3>
          <button type="button" @click="addRandomReply">添加</button>
        </div>
        <div v-for="rule in draft.replyRules" :key="rule.id" class="rule-row">
          <input v-model="rule.name" placeholder="场景名称" />
          <input v-model="rule.trigger" placeholder="什么时候出现" />
          <textarea v-model="rule.guidance" rows="2" placeholder="希望角色怎么回应" />
          <button type="button" @click="removeFrom(draft.replyRules, rule.id)">删除</button>
        </div>
      </div>
    </div>

    <button class="primary floating-save" type="button" @click="persist">保存</button>
  </section>
</template>
