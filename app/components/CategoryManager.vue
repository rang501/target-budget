<script setup lang="ts">
interface CategoryItem {
  id: number
  label: string
  sortOrder: number
  active: boolean
}

const props = defineProps<{
  items: CategoryItem[]
}>()

const emit = defineEmits<{
  create: [label: string]
  update: [id: number, data: Partial<CategoryItem>]
  delete: [id: number]
  reorder: [items: Array<{ id: number, sortOrder: number }>]
}>()

const newLabel = ref('')
const editingId = ref<number | null>(null)
const editingLabel = ref('')

function startEdit(item: CategoryItem) {
  editingId.value = item.id
  editingLabel.value = item.label
}

function saveEdit() {
  if (editingId.value !== null && editingLabel.value.trim()) {
    emit('update', editingId.value, { label: editingLabel.value.trim() })
    editingId.value = null
  }
}

function cancelEdit() {
  editingId.value = null
}

function addNew() {
  if (newLabel.value.trim()) {
    emit('create', newLabel.value.trim())
    newLabel.value = ''
  }
}

function toggleActive(item: CategoryItem) {
  emit('update', item.id, { active: !item.active })
}

async function tryDelete(item: CategoryItem) {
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
    <div class="flex items-center gap-2 pt-2">
      <UInput
        v-model="newLabel"
        placeholder="New item..."
        size="sm"
        class="flex-1"
        @keydown.enter="addNew"
      />
      <UButton
        icon="i-lucide-plus"
        size="sm"
        :disabled="!newLabel.trim()"
        @click="addNew"
      />
    </div>
  </div>
</template>
