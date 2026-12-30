<script>
// The last thing focused on the page itself, ignoring menus and dialogs, which vanish when they close.
let lastOnPage = null
document.addEventListener('focusin', ({ target }) => { if (!target.closest('.v-overlay-container')) lastOnPage = target })
</script>

<script setup>
import { nextTick, watch } from 'vue'

/** v-dialog that hands focus back to where the person was. */
defineOptions({ inheritAttrs: false })
const open = defineModel({ type: Boolean })
let before = null
watch(open, async (isOpen) => {
  if (isOpen) { before = lastOnPage; return }
  await nextTick()
  const target = before?.isConnected && before.getClientRects().length ? before : document.getElementById('main')
  target?.focus({ preventScroll: true })
}, { flush: 'sync' })
</script>

<template><v-dialog v-model="open" v-bind="$attrs"><slot /></v-dialog></template>
