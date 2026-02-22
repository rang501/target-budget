<script setup lang="ts">
defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const open = ref(false)

const icons = [
  'i-lucide-folder',
  'i-lucide-home',
  'i-lucide-car',
  'i-lucide-zap',
  'i-lucide-wifi',
  'i-lucide-shield',
  'i-lucide-heart',
  'i-lucide-utensils',
  'i-lucide-shirt',
  'i-lucide-bus',
  'i-lucide-phone',
  'i-lucide-tv',
  'i-lucide-gift',
  'i-lucide-graduation-cap',
  'i-lucide-baby',
  'i-lucide-dog',
  'i-lucide-dumbbell',
  'i-lucide-plane',
  'i-lucide-music',
  'i-lucide-book-open',
  'i-lucide-briefcase',
  'i-lucide-wrench',
  'i-lucide-shopping-cart',
  'i-lucide-droplets',
  'i-lucide-flame',
  'i-lucide-stethoscope',
  'i-lucide-piggy-bank',
  'i-lucide-clapperboard',
  'i-lucide-gamepad-2',
  'i-lucide-scissors'
]

function selectIcon(icon: string) {
  emit('update:modelValue', icon)
  open.value = false
}
</script>

<template>
  <UPopover v-model:open="open">
    <UButton
      :icon="modelValue"
      variant="ghost"
      color="neutral"
      size="xs"
    />

    <template #content>
      <div class="grid grid-cols-6 gap-1 p-2 w-52">
        <button
          v-for="icon in icons"
          :key="icon"
          type="button"
          class="p-1.5 rounded-md hover:bg-elevated transition-colors flex items-center justify-center"
          :class="icon === modelValue ? 'bg-primary/15 text-primary' : ''"
          @click="selectIcon(icon)"
        >
          <UIcon
            :name="icon"
            class="w-5 h-5"
          />
        </button>
      </div>
    </template>
  </UPopover>
</template>
