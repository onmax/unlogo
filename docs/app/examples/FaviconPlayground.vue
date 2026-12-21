<script setup lang="ts">
import { ref } from "vue";
import { favicon } from "unlogo";

const site = ref("https://github.com/onmax/unlogo");
const src = ref(favicon(site.value));
const error = ref("");

function preview() {
  try {
    src.value = favicon(site.value);
    error.value = "";
  } catch {
    error.value = "Enter a domain or an HTTP or HTTPS link.";
  }
}
</script>

<template>
  <form class="grid w-full gap-3 text-left" @submit.prevent="preview">
    <label for="site" class="font-medium">Website</label>
    <div class="flex gap-2">
      <input
        id="site"
        v-model="site"
        inputmode="url"
        required
        autocomplete="off"
        autocapitalize="off"
        :spellcheck="false"
        :aria-invalid="!!error"
        aria-describedby="result"
        class="min-w-0 flex-1 rounded-md border border-default px-3 py-2 text-base"
      />
      <button type="submit" class="cursor-pointer rounded-md bg-inverted px-4 font-medium text-inverted">
        Show icon
      </button>
    </div>
    <output id="result" class="flex min-h-14 items-center gap-3">
      <span v-if="error" class="break-all text-error">{{ error }}</span>
      <template v-else>
        <img
          :key="src"
          :src
          alt=""
          width="32"
          height="32"
          referrerpolicy="no-referrer"
          @error="error = 'Could not load ' + src"
        />
        <code class="break-all">{{ src }}</code>
      </template>
    </output>
  </form>
</template>
