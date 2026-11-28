import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';

// https://astro.build/config
export default defineConfig({
  integrations: [
    svelte(),
    tailwind({
      applyBaseStyles: false,
    }),
  ],
  output: 'static',
  // webmcp.ts is loaded on demand; pre-bundle zod so Vite doesn't re-optimize mid-session (504 Outdated Optimize Dep).
  vite: { optimizeDeps: { include: ['zod/v4'] } },
});
