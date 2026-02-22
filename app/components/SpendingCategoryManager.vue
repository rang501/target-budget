<script setup lang="ts">
import type { SpendingCategoryGroup, SpendingCategory } from '~/composables/useBudgetCategories'

const props = defineProps<{
  groups: SpendingCategoryGroup[]
  categories: SpendingCategory[]
}>()

const emit = defineEmits<{
  createGroup: [label: string, icon: string]
  updateGroup: [id: number, data: Partial<SpendingCategoryGroup>]
  deleteGroup: [id: number]
  reorderGroups: [items: Array<{ id: number, sortOrder: number }>]
  createCategory: [label: string, groupId: number | null]
  updateCategory: [id: number, data: Partial<SpendingCategory>]
  deleteCategory: [id: number]
  reorderCategories: [items: Array<{ id: number, sortOrder: number, groupId?: number | null }>]
}>()

const sortedGroups = computed(() => [...props.groups].sort((a, b) => a.sortOrder - b.sortOrder))

function categoriesForGroup(groupId: number | null) {
  return [...props.categories]
    .filter(c => c.groupId === groupId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

// Group editing
const editingGroupId = ref<number | null>(null)
const editingGroupLabel = ref('')
const newGroupLabel = ref('')

function startEditGroup(group: SpendingCategoryGroup) {
  editingGroupId.value = group.id
  editingGroupLabel.value = group.label
}

function saveEditGroup() {
  if (editingGroupId.value !== null && editingGroupLabel.value.trim()) {
    emit('updateGroup', editingGroupId.value, { label: editingGroupLabel.value.trim() })
    editingGroupId.value = null
  }
}

function cancelEditGroup() {
  editingGroupId.value = null
}

function addGroup() {
  if (newGroupLabel.value.trim()) {
    emit('createGroup', newGroupLabel.value.trim(), 'i-lucide-folder')
    newGroupLabel.value = ''
  }
}

// Category editing
const editingCatId = ref<number | null>(null)
const editingCatLabel = ref('')
const newCatLabels = ref<Record<string, string>>({})

function startEditCategory(cat: SpendingCategory) {
  editingCatId.value = cat.id
  editingCatLabel.value = cat.label
}

function saveEditCategory() {
  if (editingCatId.value !== null && editingCatLabel.value.trim()) {
    emit('updateCategory', editingCatId.value, { label: editingCatLabel.value.trim() })
    editingCatId.value = null
  }
}

function cancelEditCategory() {
  editingCatId.value = null
}

function addCategory(groupId: number | null) {
  const key = String(groupId)
  const label = newCatLabels.value[key]?.trim()
  if (label) {
    emit('createCategory', label, groupId)
    newCatLabels.value[key] = ''
  }
}

function toggleActive(cat: SpendingCategory) {
  emit('updateCategory', cat.id, { active: !cat.active })
}

// Collapsed state per group
const collapsedGroups = ref<Set<number>>(new Set())

function toggleCollapse(groupId: number) {
  if (collapsedGroups.value.has(groupId)) {
    collapsedGroups.value.delete(groupId)
  } else {
    collapsedGroups.value.add(groupId)
  }
}

// Drag and drop for categories between groups
const dragCatId = ref<number | null>(null)
const dropTarget = ref<{ groupId: number | null, index: number } | null>(null)

function onCatDragStart(e: DragEvent, catId: number) {
  dragCatId.value = catId
  e.dataTransfer!.effectAllowed = 'move'
}

function onCatDragOver(e: DragEvent, groupId: number | null, index: number) {
  e.preventDefault()
  dropTarget.value = { groupId, index }
}

function onGroupDragOver(e: DragEvent, groupId: number | null) {
  e.preventDefault()
  const cats = categoriesForGroup(groupId)
  dropTarget.value = { groupId, index: cats.length }
}

function onCatDrop(groupId: number | null, index: number) {
  if (dragCatId.value === null) return

  const draggedCat = props.categories.find(c => c.id === dragCatId.value)
  if (!draggedCat) return

  const targetCats = categoriesForGroup(groupId).filter(c => c.id !== dragCatId.value)
  targetCats.splice(index, 0, draggedCat)

  // Build reorder items for this group
  const items = targetCats.map((c, i) => ({
    id: c.id,
    sortOrder: i,
    groupId
  }))

  // If the category moved from another group, also re-sort the source group
  if (draggedCat.groupId !== groupId) {
    const sourceCats = categoriesForGroup(draggedCat.groupId).filter(c => c.id !== dragCatId.value)
    sourceCats.forEach((c, i) => {
      items.push({ id: c.id, sortOrder: i, groupId: draggedCat.groupId })
    })
  }

  emit('reorderCategories', items)
  dragCatId.value = null
  dropTarget.value = null
}

function onCatDragEnd() {
  dragCatId.value = null
  dropTarget.value = null
}

function isDropTarget(groupId: number | null, index: number) {
  return dropTarget.value?.groupId === groupId && dropTarget.value?.index === index
}

// Drag and drop for groups
const dragGroupId = ref<number | null>(null)
const dropGroupIndex = ref<number | null>(null)

function onGroupDragStart(e: DragEvent, groupId: number) {
  dragGroupId.value = groupId
  e.dataTransfer!.effectAllowed = 'move'
}

function onGroupReorderDragOver(e: DragEvent, index: number) {
  e.preventDefault()
  dropGroupIndex.value = index
}

function onGroupDrop(index: number) {
  if (dragGroupId.value === null) return

  const sorted = [...sortedGroups.value]
  const fromIndex = sorted.findIndex(g => g.id === dragGroupId.value)
  if (fromIndex === -1 || fromIndex === index) {
    dragGroupId.value = null
    dropGroupIndex.value = null
    return
  }

  const [moved] = sorted.splice(fromIndex, 1)
  if (!moved) return
  sorted.splice(index, 0, moved)

  emit('reorderGroups', sorted.map((g, i) => ({ id: g.id, sortOrder: i })))
  dragGroupId.value = null
  dropGroupIndex.value = null
}

function onGroupDragEnd() {
  dragGroupId.value = null
  dropGroupIndex.value = null
}
</script>

<template>
  <div class="space-y-4">
    <!-- Groups -->
    <div
      v-for="(group, gi) in sortedGroups"
      :key="group.id"
      class="border border-[var(--ui-border)] rounded-lg overflow-hidden"
      :class="[
        dropGroupIndex === gi && dragGroupId !== null ? 'ring-2 ring-primary' : '',
        dragGroupId === group.id ? 'opacity-30' : ''
      ]"
      :draggable="editingGroupId !== group.id"
      @dragstart.stop="onGroupDragStart($event, group.id)"
      @dragover.stop="onGroupReorderDragOver($event, gi)"
      @drop.stop="onGroupDrop(gi)"
      @dragend="onGroupDragEnd"
    >
      <!-- Group header -->
      <div class="flex items-center gap-2 px-3 py-2 bg-elevated">
        <UIcon
          name="i-lucide-grip-vertical"
          class="w-4 h-4 text-muted cursor-grab shrink-0"
        />

        <IconPicker
          :model-value="group.icon"
          @update:model-value="emit('updateGroup', group.id, { icon: $event })"
        />

        <template v-if="editingGroupId === group.id">
          <UInput
            v-model="editingGroupLabel"
            size="sm"
            class="flex-1"
            autofocus
            @keydown.enter="saveEditGroup"
            @keydown.escape="cancelEditGroup"
          />
          <UButton
            icon="i-lucide-check"
            size="xs"
            color="primary"
            variant="ghost"
            @click="saveEditGroup"
          />
          <UButton
            icon="i-lucide-x"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="cancelEditGroup"
          />
        </template>
        <template v-else>
          <span
            class="flex-1 text-sm font-medium cursor-pointer"
            @click="toggleCollapse(group.id)"
          >
            {{ group.label }}
            <span class="text-muted text-xs ml-1">({{ categoriesForGroup(group.id).length }})</span>
          </span>

          <UButton
            :icon="collapsedGroups.has(group.id) ? 'i-lucide-chevron-right' : 'i-lucide-chevron-down'"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="toggleCollapse(group.id)"
          />
          <UButton
            icon="i-lucide-pencil"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="startEditGroup(group)"
          />
          <UButton
            icon="i-lucide-trash-2"
            size="xs"
            color="error"
            variant="ghost"
            @click="emit('deleteGroup', group.id)"
          />
        </template>
      </div>

      <!-- Group categories -->
      <div
        v-if="!collapsedGroups.has(group.id)"
        class="px-1 py-1"
        @dragover.stop="onGroupDragOver($event, group.id)"
        @drop.stop="onCatDrop(group.id, categoriesForGroup(group.id).length)"
      >
        <div
          v-for="(cat, ci) in categoriesForGroup(group.id)"
          :key="cat.id"
          :draggable="editingCatId !== cat.id"
          :class="[
            'flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors group/item',
            'hover:bg-elevated',
            !cat.active ? 'opacity-50' : '',
            isDropTarget(group.id, ci) ? 'border-t-2 border-primary' : '',
            dragCatId === cat.id ? 'opacity-30' : ''
          ]"
          @dragstart.stop="onCatDragStart($event, cat.id)"
          @dragover.stop="onCatDragOver($event, group.id, ci)"
          @drop.stop="onCatDrop(group.id, ci)"
          @dragend="onCatDragEnd"
        >
          <UIcon
            name="i-lucide-grip-vertical"
            class="w-4 h-4 text-muted opacity-0 group-hover/item:opacity-100 cursor-grab shrink-0"
          />

          <template v-if="editingCatId === cat.id">
            <UInput
              v-model="editingCatLabel"
              size="sm"
              class="flex-1"
              autofocus
              @keydown.enter="saveEditCategory"
              @keydown.escape="cancelEditCategory"
            />
            <UButton
              icon="i-lucide-check"
              size="xs"
              color="primary"
              variant="ghost"
              @click="saveEditCategory"
            />
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="cancelEditCategory"
            />
          </template>
          <template v-else>
            <span
              class="flex-1 text-sm"
              :class="{ 'line-through': !cat.active }"
            >{{ cat.label }}</span>
            <UBadge
              v-if="!cat.active"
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
              class="opacity-0 group-hover/item:opacity-100"
              @click="startEditCategory(cat)"
            />
            <UButton
              :icon="cat.active ? 'i-lucide-eye-off' : 'i-lucide-eye'"
              size="xs"
              color="neutral"
              variant="ghost"
              class="opacity-0 group-hover/item:opacity-100"
              @click="toggleActive(cat)"
            />
            <UButton
              icon="i-lucide-trash-2"
              size="xs"
              color="error"
              variant="ghost"
              class="opacity-0 group-hover/item:opacity-100"
              @click="emit('deleteCategory', cat.id)"
            />
          </template>
        </div>

        <!-- Empty group drop zone -->
        <div
          v-if="categoriesForGroup(group.id).length === 0"
          class="px-3 py-3 text-xs text-muted text-center"
        >
          Drag categories here
        </div>

        <!-- Add new category to group -->
        <div class="flex items-center gap-2 px-3 py-1.5">
          <UInput
            v-model="newCatLabels[String(group.id)]"
            placeholder="New category..."
            size="sm"
            class="flex-1"
            @keydown.enter="addCategory(group.id)"
          />
          <UButton
            icon="i-lucide-plus"
            size="sm"
            variant="ghost"
            :disabled="!newCatLabels[String(group.id)]?.trim()"
            @click="addCategory(group.id)"
          />
        </div>
      </div>
    </div>

    <!-- Ungrouped categories -->
    <div
      v-if="categoriesForGroup(null).length > 0 || sortedGroups.length > 0"
      class="border border-[var(--ui-border)] rounded-lg overflow-hidden"
    >
      <div class="flex items-center gap-2 px-3 py-2 bg-elevated">
        <UIcon
          name="i-lucide-inbox"
          class="w-4 h-4 text-muted"
        />
        <span class="flex-1 text-sm font-medium text-muted">
          Ungrouped
          <span class="text-xs ml-1">({{ categoriesForGroup(null).length }})</span>
        </span>
      </div>

      <div
        class="px-1 py-1"
        @dragover.stop="onGroupDragOver($event, null)"
        @drop.stop="onCatDrop(null, categoriesForGroup(null).length)"
      >
        <div
          v-for="(cat, ci) in categoriesForGroup(null)"
          :key="cat.id"
          :draggable="editingCatId !== cat.id"
          :class="[
            'flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors group/item',
            'hover:bg-elevated',
            !cat.active ? 'opacity-50' : '',
            isDropTarget(null, ci) ? 'border-t-2 border-primary' : '',
            dragCatId === cat.id ? 'opacity-30' : ''
          ]"
          @dragstart.stop="onCatDragStart($event, cat.id)"
          @dragover.stop="onCatDragOver($event, null, ci)"
          @drop.stop="onCatDrop(null, ci)"
          @dragend="onCatDragEnd"
        >
          <UIcon
            name="i-lucide-grip-vertical"
            class="w-4 h-4 text-muted opacity-0 group-hover/item:opacity-100 cursor-grab shrink-0"
          />

          <template v-if="editingCatId === cat.id">
            <UInput
              v-model="editingCatLabel"
              size="sm"
              class="flex-1"
              autofocus
              @keydown.enter="saveEditCategory"
              @keydown.escape="cancelEditCategory"
            />
            <UButton
              icon="i-lucide-check"
              size="xs"
              color="primary"
              variant="ghost"
              @click="saveEditCategory"
            />
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              @click="cancelEditCategory"
            />
          </template>
          <template v-else>
            <span
              class="flex-1 text-sm"
              :class="{ 'line-through': !cat.active }"
            >{{ cat.label }}</span>
            <UBadge
              v-if="!cat.active"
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
              class="opacity-0 group-hover/item:opacity-100"
              @click="startEditCategory(cat)"
            />
            <UButton
              :icon="cat.active ? 'i-lucide-eye-off' : 'i-lucide-eye'"
              size="xs"
              color="neutral"
              variant="ghost"
              class="opacity-0 group-hover/item:opacity-100"
              @click="toggleActive(cat)"
            />
            <UButton
              icon="i-lucide-trash-2"
              size="xs"
              color="error"
              variant="ghost"
              class="opacity-0 group-hover/item:opacity-100"
              @click="emit('deleteCategory', cat.id)"
            />
          </template>
        </div>

        <div
          v-if="categoriesForGroup(null).length === 0"
          class="px-3 py-3 text-xs text-muted text-center"
        >
          Drag categories here to ungroup them
        </div>
      </div>
    </div>

    <!-- Add new category (ungrouped) when no groups exist -->
    <div
      v-if="sortedGroups.length === 0"
      class="flex items-center gap-2"
    >
      <UInput
        v-model="newCatLabels['null']"
        placeholder="New category..."
        size="sm"
        class="flex-1"
        @keydown.enter="addCategory(null)"
      />
      <UButton
        icon="i-lucide-plus"
        size="sm"
        :disabled="!newCatLabels['null']?.trim()"
        @click="addCategory(null)"
      />
    </div>

    <!-- Add new group -->
    <div class="flex items-center gap-2 pt-2 border-t border-[var(--ui-border)]">
      <UInput
        v-model="newGroupLabel"
        placeholder="New group..."
        size="sm"
        class="flex-1"
        @keydown.enter="addGroup"
      />
      <UButton
        icon="i-lucide-plus"
        label="Add Group"
        size="sm"
        variant="outline"
        :disabled="!newGroupLabel.trim()"
        @click="addGroup"
      />
    </div>
  </div>
</template>
