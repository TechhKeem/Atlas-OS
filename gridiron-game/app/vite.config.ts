import { defineConfig } from 'vitest/config';
export default defineConfig({ base: './', assetsInclude: ['**/*.glb'], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, rolldownOptions: { input: ['index.html', 'drive.html'] } },
  // whole drives and thousands of plays are simulated in one test; the limit catches a hang, not a busy machine
  test: { testTimeout: 60000 },
});
