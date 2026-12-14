<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Hash, Plus, X } from 'lucide-vue-next'
import { AdminApi } from '../services/adminApi'
import type { TagSummaryItem } from '../types'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    label?: string
    placeholder?: string
    compact?: boolean
    showSuggestions?: boolean
  }>(),
  {
    modelValue: () => [],
    label: 'هشتگ‌ها (مرتبط‌سازی در کل سایت)',
    placeholder: 'مثلاً: محرم، کمک مومنانه، نوجوانان (Enter برای افزودن)',
    compact: false,
    showSuggestions: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const draft = ref('')
const focused = ref(false)
const knownTags = ref<TagSummaryItem[]>([])

function normalizeOne(raw: string): string {
  return raw
    .trim()
    .replace(/^[#＃]+/, '')
    .replace(/\s+/g, ' ')
    .slice(0, 50)
    .trim()
}

function addFromString(raw: string) {
  const parts = raw.split(/[،,\n#＃]+/)
  const current = [...(props.modelValue || [])]
  const seen = new Set(current.map((t) => t.toLowerCase()))
  let changed = false

  for (const part of parts) {
    const clean = normalizeOne(part)
    if (!clean) continue
    const key = clean.toLowerCase()
    if (seen.has(key)) continue
    if (current.length >= 20) break
    seen.add(key)
    current.push(clean)
    changed = true
  }

  if (changed) {
    emit('update:modelValue', current)
  }
}

function commitDraft() {
  if (!draft.value.trim()) return
  addFromString(draft.value)
  draft.value = ''
}

function removeTag(idx: number) {
  const next = [...(props.modelValue || [])]
  next.splice(idx, 1)
  emit('update:modelValue', next)
}

function onInputKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
    e.preventDefault()
    commitDraft()
    return
  }
  if (e.key === 'Backspace' && !draft.value && (props.modelValue || []).length > 0) {
    removeTag(props.modelValue.length - 1)
  }
}

function onInputChange() {
  if (/[،,\n]/.test(draft.value)) {
    const parts = draft.value.split(/[،,\n]+/)
    const tail = parts.pop() || ''
    if (parts.length) {
      addFromString(parts.join(','))
      draft.value = tail
    }
  }
}

function onBlur() {
  focused.value = false
  if (draft.value.trim()) {
    commitDraft()
  }
}

const availableSuggestions = computed(() => {
  const activeSet = new Set((props.modelValue || []).map((t) => t.toLowerCase()))
  const q = normalizeOne(draft.value).toLowerCase()
  return knownTags.value
    .filter((item) => !activeSet.has(item.tag.toLowerCase()))
    .filter((item) => !q || item.tag.toLowerCase().includes(q))
    .slice(0, props.compact ? 6 : 10)
})

function pickSuggestion(tag: string) {
  addFromString(tag)
  draft.value = ''
}

onMounted(async () => {
  if (!props.showSuggestions) return
  try {
    const res = await AdminApi.getTags()
    knownTags.value = res.items || []
  } catch {
    // non-fatal
  }
})
</script>

<template>
  <div class="hashtag-field" :class="{ 'is-compact': compact }">
    <label v-if="label" class="hashtag-label">
      <Hash :size="14" class="hash-ico" />
      <span>{{ label }}</span>
    </label>

    <div class="hashtag-box" :class="{ 'is-focused': focused }">
      <span v-for="(tag, idx) in modelValue" :key="tag" class="tag-chip">
        <span class="tag-hash">#</span>
        <span>{{ tag }}</span>
        <button
          type="button"
          class="tag-remove"
          :aria-label="`حذف هشتگ ${tag}`"
          @click="removeTag(idx)"
        >
          <X :size="12" />
        </button>
      </span>

      <div class="tag-input-row">
        <input
          v-model="draft"
          type="text"
          class="tag-raw-input"
          :placeholder="modelValue?.length ? 'هشتگ دیگر...' : placeholder"
          @focus="focused = true"
          @blur="onBlur"
          @keydown="onInputKeydown"
          @input="onInputChange"
        />
        <button
          v-if="draft.trim()"
          type="button"
          class="btn btn-outline btn-sm tag-add-btn"
          @mousedown.prevent="commitDraft"
        >
          <Plus :size="13" />
          <span>افزودن</span>
        </button>
      </div>
    </div>

    <div v-if="showSuggestions && availableSuggestions.length" class="tag-suggestions">
      <span class="sug-label">پیشنهاد از هشتگ‌های موجود:</span>
      <button
        v-for="s in availableSuggestions"
        :key="s.tag"
        type="button"
        class="sug-chip"
        @mousedown.prevent="pickSuggestion(s.tag)"
      >
        <span>#{{ s.tag }}</span>
        <span class="sug-count tabular">{{ s.count }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.hashtag-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hashtag-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.83rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.hash-ico {
  color: var(--primary);
}

.hashtag-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 42px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--bg-input);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.is-compact .hashtag-box {
  min-height: 36px;
  padding: 4px 8px;
}

.hashtag-box.is-focused {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-soft);
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 7px;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid color-mix(in srgb, var(--primary) 26%, transparent);
  font-size: 0.8rem;
  font-weight: 700;
}

.tag-hash {
  opacity: 0.75;
}

.tag-remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 1px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  opacity: 0.75;
}

.tag-remove:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--primary) 18%, transparent);
}

.tag-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 180px;
  min-width: 150px;
}

.tag-raw-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 0.86rem;
  padding: 4px 2px;
  outline: none;
}

.tag-add-btn {
  min-height: 28px;
  padding: 3px 9px;
  font-size: 0.76rem;
}

.tag-suggestions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-top: 2px;
}

.sug-label {
  font-size: 0.76rem;
  color: var(--text-tertiary);
}

.sug-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px dashed var(--border-strong);
  background: var(--bg-surface-2);
  color: var(--text-secondary);
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}

.sug-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}

.sug-count {
  font-size: 0.7rem;
  opacity: 0.7;
}
</style>
