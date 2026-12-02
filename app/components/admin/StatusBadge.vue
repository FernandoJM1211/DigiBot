<script setup lang="ts">
import { CONTENT_STATUS_LABEL, type ContentStatus } from '#shared/utils/status'

const props = defineProps<{ status: string }>()

const color = computed(() => (props.status === 'ACTIVE' ? 'success' : props.status === 'DELETED' ? 'error' : 'neutral'))
const label = computed(() => CONTENT_STATUS_LABEL[props.status as ContentStatus] ?? props.status)
</script>

<template>
  <UBadge :color="color" variant="subtle">{{ label }}</UBadge>
</template>
