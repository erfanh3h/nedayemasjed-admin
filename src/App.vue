<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { adminStore } from './stores/adminStore'

onMounted(() => {
  adminStore.checkAuth()
})
</script>

<template>
  <RouterView v-if="!adminStore.checkingAuth" />
  <div v-else style="min-height: 100vh; display: grid; place-items: center">در حال بررسی دسترسی...</div>

  <div class="toast-stack">
    <div v-for="t in adminStore.toasts" :key="t.id" class="toast" :class="`toast-${t.type}`">
      {{ t.message }}
    </div>
  </div>
</template>
