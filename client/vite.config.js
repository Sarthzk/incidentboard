import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // In dev, forward /api calls to the Express server so the browser sees one origin.
  server: { proxy: { '/api': 'http://localhost:5001' } },
  test: { environment: 'jsdom', globals: true, setupFiles: './tests/setup.js' },
});
