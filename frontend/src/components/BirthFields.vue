<script setup>
import { computed } from 'vue'
import { adToBs, bsToAd, formatBs, today } from '@/lib/dates'

const model = defineModel({ type: Object, required: true })
const errors = defineModel('errors', { type: Object, default: () => ({}) })
const clear = () => { errors.value = { ...errors.value, birthDate: '', birthDateBs: '' } }

// Typing in either calendar fills in the other.
function setBs (value) {
  clear()
  const text = (value || '').trim().replace(/[/.]/g, '-')
  model.value = { ...model.value, birthDateBs: text, birthDate: text ? bsToAd(text) || '' : '' }
}
function setAd (value) {
  clear()
  model.value = { ...model.value, birthDate: value || '', birthDateBs: (value && adToBs(value)) || '' }
}
const bsHint = computed(() => (bsToAd(model.value.birthDateBs) ? formatBs(model.value.birthDateBs) : 'Year-month-day, such as 2069-07-15'))
</script>

<template>
  <div>
    <label class="field-label" for="f-birthDateBs">Date of birth in BS</label>
    <v-text-field id="f-birthDateBs" :model-value="model.birthDateBs" :error-messages="errors.birthDateBs" :hint="bsHint" persistent-hint maxlength="10" autocomplete="off" @update:model-value="setBs" />
  </div>
  <div>
    <label class="field-label" for="f-birthDate">Date of birth in AD</label>
    <v-text-field id="f-birthDate" type="date" :max="today()" :model-value="model.birthDate" :error-messages="errors.birthDate" hint="Fill in either one" persistent-hint @update:model-value="setAd" />
  </div>
</template>
