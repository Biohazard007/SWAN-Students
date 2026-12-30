<script setup>
import { mdiAlertCircleOutline, mdiCheck, mdiClockOutline, mdiMinusCircleOutline } from '@mdi/js'
defineProps({ status: { type: Object, required: true } })
const LOOK = { active: ['good', mdiCheck], ending: ['warn', mdiClockOutline], ended: ['bad', mdiAlertCircleOutline], none: ['plain', mdiMinusCircleOutline] }
</script>

<template><span class="chip" :class="LOOK[status.key][0]"><v-icon :icon="LOOK[status.key][1]" size="16" />{{ status.label }}</span></template>
