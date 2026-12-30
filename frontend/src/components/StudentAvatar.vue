<script setup>
import { computed, ref, watch } from 'vue'
import SecureImage from './SecureImage.vue'

const props = defineProps({ student: { type: Object, required: true }, size: { type: Number, default: 40 } })
const failed = ref(false)
watch(() => props.student.profilePic, () => { failed.value = false })
const initials = computed(() => props.student.name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase())
</script>

<template>
  <span class="avatar" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.38}px` }" aria-hidden="true">
    <span>{{ initials }}</span>
    <SecureImage v-if="student.profilePic && !failed" :path="`/students/profile-pic/${student.profilePic}`" @failed="failed = true" />
  </span>
</template>

<style scoped>
.avatar { position: relative; flex: none; display: inline-grid; place-items: center; overflow: hidden; border-radius: 6px; background: var(--green-wash); color: var(--green-dark); font-weight: 600; line-height: 1; }
.avatar :deep(img) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
</style>
