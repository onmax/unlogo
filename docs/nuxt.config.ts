export default defineNuxtConfig({
  modules: ["@vite-hub/docs/nuxt"],
  docs: {
    ogImage: false,
    site: {
      name: "unlogo",
      url: process.env.NUXT_SITE_URL || "http://localhost:3000",
      description: "Find a favicon, display an avatar or generate icons for your site.",
      logo: { light: "/favicon.svg" },
    },
    start: {
      section: "guide",
      links: [
        { label: "Vue and React", to: "/guide/components" },
        { label: "Playground", to: "/" },
      ],
    },
    github: { repo: "onmax/unlogo", dir: "docs/content" },
    socials: [
      {
        label: "unlogo on npm",
        icon: "i-simple-icons-npm",
        to: "https://www.npmjs.com/package/unlogo",
      },
    ],
  },
  compatibilityDate: "2026-11-01",
});
