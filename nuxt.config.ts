export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxt/ui'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      title: 'YouYou Stock — Gestion du stock maison',
      htmlAttrs: {
        lang: 'fr'
      },
      meta: [
        {
          name: 'description',
          content: 'Gestion du stock alimentaire et consommables avec catégories hiérarchiques, alertes de péremption et seuils de réapprovisionnement.'
        }
      ]
    }
  },

  colorMode: {
    preference: 'system'
  },

  nitro: {
    externals: {
      inline: []
    },
    rollupConfig: {
      external: ['node:sqlite']
    }
  }
})
