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
  <div v-else class="boot-loader">
    <div class="boot-spinner" aria-hidden="true" />
    <span class="boot-text">در حال بررسی دسترسی...</span>
  </div>
  <div class="toast-stack">
    <div v-for="t in adminStore.toasts" :key="t.id" class="toast" :class="`toast-${t.type}`">
      {{ t.message }}
    </div>
  </div>
</template>

<style scoped>
.boot-loader {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: var(--bg-canvas);
}

.boot-spinner {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 2.5px solid var(--border);
  border-top-color: var(--primary);
  animation: boot-spin 0.75s linear infinite;
}

.boot-text {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-secondary);
}

@keyframes boot-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
