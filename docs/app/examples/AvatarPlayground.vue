<script setup lang="ts">
import { ref } from "vue";
import { Avatar } from "unlogo/vue";

const name = ref("Ada Lovelace");
</script>

<template>
  <div class="grid w-full gap-2 text-left">
    <label for="author" class="font-medium">Name</label>
    <div class="flex items-center gap-3">
      <Avatar :name="name" :size="48" class="shrink-0 bg-elevated font-medium" />
      <input
        id="author"
        v-model="name"
        class="min-w-0 flex-1 rounded-md border border-default px-3 py-2 text-base"
      />
    </div>
  </div>
</template>
