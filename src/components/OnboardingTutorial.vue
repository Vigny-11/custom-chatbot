<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{ step: number }>();
defineEmits<{
  next: [];
  prev: [];
  skip: [];
  finish: [];
}>();

const spotlight = ref({ top: 0, left: 0, width: 0, height: 0 });

const steps = [
  {
    title: '欢迎使用陪伴工坊',
    body: '这里可以创建属于你的陪伴。先搭好角色世界，再去体验真实聊天。',
  },
  {
    title: '创建陪伴',
    body: '点击“创建新的陪伴”，建立你的第一个陪伴空间。',
    target: '[data-tour="create-companion"]',
  },
  {
    title: '进入工作区',
    body: '在“我的陪伴”里点击“进入编辑”，就能整理角色、互动和聊天内容。',
  },
  {
    title: '创建角色',
    body: '角色是聊天体验的核心。你可以添加头像、介绍和说话方式。',
  },
  {
    title: '打开聊天',
    body: '准备好后，进入“开始聊天”体验你的陪伴。',
    target: '[data-tour="chat-entry"]',
  },
];

const current = computed(() => steps[props.step]);
const hasTarget = computed(() => Boolean(current.value.target && spotlight.value.width > 0));

function updateSpotlight() {
  const target = current.value.target ? document.querySelector(current.value.target) : undefined;
  if (!target) {
    spotlight.value = { top: 0, left: 0, width: 0, height: 0 };
    return;
  }

  const rect = target.getBoundingClientRect();
  spotlight.value = {
    top: Math.max(8, rect.top - 8),
    left: Math.max(8, rect.left - 8),
    width: rect.width + 16,
    height: rect.height + 16,
  };
}

watch(
  () => props.step,
  async () => {
    await nextTick();
    updateSpotlight();
  },
);

onMounted(() => {
  updateSpotlight();
  window.addEventListener('resize', updateSpotlight);
  window.addEventListener('scroll', updateSpotlight, true);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateSpotlight);
  window.removeEventListener('scroll', updateSpotlight, true);
});
</script>

<template>
  <div class="tutorial-overlay">
    <div
      v-if="hasTarget"
      class="tutorial-spotlight"
      :style="{
        top: `${spotlight.top}px`,
        left: `${spotlight.left}px`,
        width: `${spotlight.width}px`,
        height: `${spotlight.height}px`,
      }"
    ></div>

    <section class="tutorial-card" :class="{ 'with-target': hasTarget }">
      <div class="tutorial-progress">
        <span>{{ step + 1 }}/5</span>
        <div>
          <i v-for="(_, index) in steps" :key="index" :class="{ active: index <= step }"></i>
        </div>
      </div>
      <h2>{{ current.title }}</h2>
      <p>{{ current.body }}</p>
      <div class="tutorial-actions">
        <button type="button" @click="$emit('skip')">跳过</button>
        <button v-if="step > 0" type="button" @click="$emit('prev')">上一步</button>
        <button v-if="step < steps.length - 1" class="primary" type="button" @click="$emit('next')">下一步</button>
        <button v-else class="primary" type="button" @click="$emit('finish')">开始使用</button>
      </div>
    </section>
  </div>
</template>
