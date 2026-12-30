<script setup>
import AppDialog from './AppDialog.vue'
defineProps({ modelValue: Boolean, title: { type: String, required: true }, action: { type: String, required: true }, busy: Boolean, danger: Boolean })
defineEmits(['update:modelValue', 'confirm'])
</script>

<template>
  <AppDialog :model-value="modelValue" max-width="460" :persistent="busy" :aria-label="title" @update:model-value="$emit('update:modelValue', $event)">
    <v-card>
      <h2 class="dialog-title">{{ title }}</h2>
      <div class="dialog-body"><slot /></div>
      <div class="dialog-actions">
        <v-btn variant="text" :disabled="busy" @click="$emit('update:modelValue', false)">Cancel</v-btn>
        <v-btn :color="danger ? 'error' : 'primary'" :loading="busy" @click="$emit('confirm')">{{ action }}</v-btn>
      </div>
    </v-card>
  </AppDialog>
</template>
