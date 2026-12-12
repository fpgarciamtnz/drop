<script setup lang="ts">
defineProps<{
  name: string
  image?: string
  state: "read" | "working"
  version?: number
}>()
</script>

<template>
  <span class="agent-activity">
    <UAvatar aria-hidden="true" :alt="name" class="size-[18px] shrink-0 text-[7px]" :src="image" />
    <span class="min-w-0 truncate">{{ name }}</span>
    <span class="shrink-0"
      >· {{ state === "read" ? "Read" : "Working" }}<template v-if="version"> on v{{ version }}</template></span
    >
    <span v-if="state === 'working'" aria-hidden="true" class="beats"><i /><i /><i /></span>
  </span>
</template>

<style scoped>
.agent-activity {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
  color: color-mix(in oklab, var(--color-tool) 80%, var(--foreground));
  font-size: 12px;
  font-weight: 520;
  line-height: 20px;
}

.beats {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 10px;
  padding-top: 4px;
}

.beats i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
}

@media (prefers-reduced-motion: no-preference) {
  .beats i {
    animation: bounce 1.18s ease-in-out infinite both;
  }
  .beats i:nth-child(2) {
    animation-delay: 0.125s;
  }
  .beats i:nth-child(3) {
    animation-delay: 0.25s;
  }
}

@keyframes bounce {
  0%,
  52%,
  100% {
    transform: translateY(0);
    opacity: 0.73;
  }
  24% {
    transform: translateY(-2px);
    opacity: 1;
  }
}
</style>
