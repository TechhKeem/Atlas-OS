import { defineConfig } from 'vite';
export default defineConfig({ base: './', assetsInclude: ['**/*.glb'], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, rolldownOptions: { input: ['index.html', 'drive.html'] } } });
