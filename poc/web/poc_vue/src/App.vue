<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
const catalogue = ref<{ actions: string[]; reactions: string[] } | null>(null)
const action = ref('')
const reaction = ref('')

// The list of Actions and REActions comes from the "server", not from the code.
onMounted(async () => {
  catalogue.value = await (await fetch('/about.json')).json()
})
const changeLanguage = () => {
  document.documentElement.lang = locale.value
}
</script>

<template>
  <main>
    <h1>{{ t('title') }}</h1>

    <label for="lang">{{ t('language') }}</label>
    <select id="lang" v-model="locale" @change="changeLanguage">
      <option value="en">English</option>
      <option value="fr">Français</option>
    </select>

    <p v-if="!catalogue">{{ t('loading') }}</p>
    <template v-else>
      <label for="action">{{ t('when') }}</label>
      <select id="action" v-model="action">
        <option value="">{{ t('choose') }}</option>
        <option v-for="id in catalogue.actions" :key="id" :value="id">{{ t(`names["${id}"]`) }}</option>
      </select>

      <label for="reaction">{{ t('then') }}</label>
      <select id="reaction" v-model="reaction">
        <option value="">{{ t('choose') }}</option>
        <option v-for="id in catalogue.reactions" :key="id" :value="id">{{ t(`names["${id}"]`) }}</option>
      </select>

      <p v-if="action && reaction" role="status">
        {{ t('result', { action: t(`names["${action}"]`), reaction: t(`names["${reaction}"]`) }) }}
      </p>
    </template>
  </main>
</template>
