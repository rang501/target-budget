<script setup lang="ts">
import type { Account } from '~/composables/useAccounts'

const props = defineProps<{
  items: Account[]
}>()

const emit = defineEmits<{
  create: [data: { label: string, type: string, creditLimit?: number | null }]
  update: [id: number, data: Partial<Account>]
  delete: [id: number]
  reorder: [items: Array<{ id: number, sortOrder: number }>]
}>()

const newLabel = ref('')
const newType = ref<'savings' | 'credit_card'>('savings')
const newCreditLimit = ref<number | null>(null)
const editingId = ref<number | null>(null)
const editingLabel = ref('')
const editingCreditLimit = ref<number | null>(null)

const typeOptions = [
  { label: 'Savings', value: 'savings' },
  { label: 'Credit Card', value: 'credit_card' }
]

function startEdit(item: Account) {
  editingId.value = item.id
  editingLabel.value = item.label
  editingCreditLimit.value = item.creditLimit
}

function saveEdit() {
  if (editingId.value !== null && editingLabel.value.trim()) {
    const data: Partial<Account> = { label: editingLabel.value.trim() }
    const item = props.items.find(i => i.id === editingId.value)
    if (item?.type === 'credit_card') {
      data.creditLimit = editingCreditLimit.value
    }
    emit('update', editingId.value, data)
    editingId.value = null
  }
}

function cancelEdit() {
  editingId.value = null
}

function addNew() {
  if (newLabel.value.trim()) {
    emit('create', {
      label: newLabel.value.trim(),
      type: newType.value,
      creditLimit: newType.value === 'credit_card' ? newCreditLimit.value : null
    })
    newLabel.value = ''
    newCreditLimit.value = null
  }
}

function toggleActive(item: Account) {
  emit('update', item.id, { active: !item.active })
}

function tryDelete(item: Account) {
  emit('delete', item.id)
}

// Drag and drop
const dragIndex = ref<number | null>(null)
const dropIndex = ref<number | null>(null)

function onDragStart(index: number) {
  dragIndex.value = index
}

function onDragOver(e: DragEvent, index: number) {
  e.preventDefault()
  dropIndex.value = index
}

function onDrop(index: number) {
  if (dragIndex.value === null || dragIndex.value === index) {
    dragIndex.value = null
    dropIndex.value = null
    return
  }

  const sorted = [...props.items].sort((a, b) => a.sortOrder - b.sortOrder)
  const [moved] = sorted.splice(dragIndex.value, 1)
  sorted.splice(index, 0, moved)

  emit('reorder', sorted.map((item, i) => ({ id: item.id, sortOrder: i })))

  dragIndex.value = null
  dropIndex.value = null
}

function onDragEnd() {
  dragIndex.value = null
  dropIndex.value = null
}

const sortedItems = computed(() => [...props.items].sort((a, b) => a.sortOrder - b.sortOrder))
</script>

<template>
  <div class="space-y-2">
    <div
      v-for="(item, index) in sortedItems"
      :key="item.id"
      :draggable="true"
      :class="[
        'flex items-center gap-2 px-3 py-2 rounded-lg transition-colors group',
        'hover:bg-elevated',
        !item.active ? 'opacity-50' : '',
        dropIndex === index ? 'bg-primary/10 border-t-2 border-primary' : '',
        dragIndex === index ? 'opacity-30' : ''
      ]"
      @dragstart="onDragStart(index)"
      @dragover="onDragOver($event, index)"
      @drop="onDrop(index)"
      @dragend="onDragEnd"
    >
      <UIcon
        name="i-lucide-grip-vertical"
        class="w-4 h-4 text-muted opacity-0 group-hover:opacity-100 cursor-grab shrink-0"
      />

      <!-- Edit mode -->
      <template v-if="editingId === item.id">
        <UInput
          v-model="editingLabel"
          size="sm"
          class="flex-1"
          autofocus
          @keydown.enter="saveEdit"
          @keydown.escape="cancelEdit"
        />
        <UInput
          v-if="item.type === 'credit_card'"
          v-model.number="editingCreditLimit"
          type="number"
          step="0.01"
          placeholder="Limit"
          size="sm"
          class="w-28"
        />
        <UButton
          icon="i-lucide-check"
          size="xs"
          color="primary"
          variant="ghost"
          @click="saveEdit"
        />
        <UButton
          icon="i-lucide-x"
          size="xs"
          color="neutral"
          variant="ghost"
          @click="cancelEdit"
        />
      </template>

      <!-- Display mode -->
      <template v-else>
        <span
          class="flex-1 text-sm"
          :class="{ 'line-through': !item.active }"
        >{{ item.label }}</span>

        <UBadge
          variant="subtle"
          :color="item.type === 'savings' ? 'success' : 'warning'"
          size="xs"
        >
          {{ item.type === 'savings' ? 'Savings' : 'Credit Card' }}
        </UBadge>

        <span
          v-if="item.type === 'credit_card' && item.creditLimit"
          class="text-xs text-muted"
        >
          {{ formatCurrency(item.creditLimit) }}
        </span>

        <UBadge
          v-if="!item.active"
          variant="subtle"
          color="neutral"
          size="xs"
        >
          inactive
        </UBadge>

        <UButton
          icon="i-lucide-pencil"
          size="xs"
          color="neutral"
          variant="ghost"
          class="opacity-0 group-hover:opacity-100"
          @click="startEdit(item)"
        />

        <UButton
          :icon="item.active ? 'i-lucide-eye-off' : 'i-lucide-eye'"
          size="xs"
          color="neutral"
          variant="ghost"
          class="opacity-0 group-hover:opacity-100"
          @click="toggleActive(item)"
        />

        <UButton
          icon="i-lucide-trash-2"
          size="xs"
          color="error"
          variant="ghost"
          class="opacity-0 group-hover:opacity-100"
          @click="tryDelete(item)"
        />
      </template>
    </div>

    <!-- Add new -->
    <div class="space-y-2 pt-2">
      <div class="flex items-center gap-2">
        <UInput
          v-model="newLabel"
          placeholder="Account name..."
          size="sm"
          class="flex-1"
          @keydown.enter="addNew"
        />
        <USelect
          v-model="newType"
          :items="typeOptions"
          value-key="value"
          size="sm"
          class="w-36"
        />
        <UInput
          v-if="newType === 'credit_card'"
          v-model.number="newCreditLimit"
          type="number"
          step="0.01"
          placeholder="Credit limit"
          size="sm"
          class="w-32"
        />
        <UButton
          icon="i-lucide-plus"
          size="sm"
          :disabled="!newLabel.trim()"
          @click="addNew"
        />
      </div>
    </div>
  </div>
</template>
