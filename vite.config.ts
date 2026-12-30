import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5173 },
  test: { environment: 'node', globals: true, include: ['tests/**/*.test.ts'] },
});
