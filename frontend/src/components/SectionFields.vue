<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { groupSponsors } from '@/lib/students'
import BirthFields from './BirthFields.vue'

defineProps({ section: { type: Object, required: true } })
const errors = defineModel('errors', { type: Object, default: () => ({}) })
const model = defineModel({ type: Object, required: true })
const store = useStore()
const sponsors = computed(() => groupSponsors(store.state.students || []).map((g) => g.name).sort((a, b) => a.localeCompare(b)))
const set = (key, value) => {
  model.value = { ...model.value, [key]: value ?? '' }
  if (errors.value[key]) errors.value = { ...errors.value, [key]: '' } // they are fixing it
}
</script>

<template>
  <div class="form-grid">
    <template v-for="f in section.fields" :key="f.key">
      <BirthFields v-if="f.type === 'birth'" v-model="model" v-model:errors="errors" />
      <div v-else :class="{ wide: f.wide }">
        <label class="field-label" :for="`f-${f.key}`">{{ f.label }}<span v-if="f.required" class="muted"> (required)</span></label>
        <v-select v-if="f.type === 'select'" :id="`f-${f.key}`" :model-value="model[f.key] || null" :items="f.options" :clearable="!f.required" :error-messages="errors[f.key]" placeholder="Choose" @update:model-value="set(f.key, $event)" />
        <v-combobox v-else-if="f.type === 'sponsor'" :id="`f-${f.key}`" :model-value="model[f.key]" :items="sponsors" :error-messages="errors[f.key]" hint="Pick an existing sponsor where you can, so their students stay together" persistent-hint maxlength="255" @update:model-value="set(f.key, $event)" />
        <v-text-field v-else :id="`f-${f.key}`" :type="f.inputType || (f.type === 'date' ? 'date' : 'text')" :inputmode="f.type === 'number' ? 'decimal' : undefined" :model-value="model[f.key]" :error-messages="errors[f.key]" :hint="f.hint" :persistent-hint="!!f.hint" :aria-required="f.required" maxlength="255" autocomplete="off" @update:model-value="set(f.key, $event)" />
      </div>
    </template>
  </div>
</template>
