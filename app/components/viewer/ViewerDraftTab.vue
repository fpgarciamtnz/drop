<script setup lang="ts">
import type { AgentDraftDetail } from "#shared/types"

const props = defineProps<{ draft: AgentDraftDetail }>()
defineEmits<{ back: [] }>()
const writer = computed(() => props.draft.agent?.name ?? props.draft.author.name)
const face = computed(() => props.draft.agent?.image ?? props.draft.author.image ?? undefined)
</script>

<template>
  <div
    aria-live="polite"
    class="draft-tab pointer-events-auto flex max-w-full min-w-0 shrink-0 items-center gap-1.5 border border-default bg-default py-0.5 pr-0.5 pl-2 text-xs text-muted"
    data-draft-tab
    data-state="tab"
    role="status"
  >
    <AgentActivity :image="face" :name="writer" state="working" :version="draft.version" />
    <span v-if="draft.agent?.via" class="min-w-0 truncate">· via {{ draft.agent.via }}</span>
    <AgentThreadLink class="shrink-0" :thread="draft.agent?.thread" />
    <UButton
      class="shrink-0"
      color="neutral"
      :label="`Back to v${draft.base}`"
      size="xs"
      variant="ghost"
      @click="$emit('back')"
    />
  </div>
</template>

<style scoped>
.draft-tab {
  position: relative;
  z-index: 1;
  margin-bottom: calc(-1 * var(--tab-overlap, 0px));
  padding-bottom: var(--tab-tuck, 0px);
  border-radius: 8px;
}
</style>
