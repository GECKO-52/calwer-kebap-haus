import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import path from 'path';

const templateRoot = path.resolve(import.meta.dirname);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(templateRoot, 'client', 'src'),
      '@shared': path.resolve(templateRoot, 'shared'),
      '@assets': path.resolve(templateRoot, 'attached_assets'),
    },
  },
  test: {
    projects: [
      {
        resolve: {
          alias: {
            '@': path.resolve(templateRoot, 'client', 'src'),
            '@shared': path.resolve(templateRoot, 'shared'),
            '@assets': path.resolve(templateRoot, 'attached_assets'),
          },
        },
        test: {
          name: 'shared',
          environment: 'node',
          include: ['shared/**/*.test.ts', 'shared/**/*.spec.ts'],
        },
      },
      {
        resolve: {
          alias: {
            '@': path.resolve(templateRoot, 'client', 'src'),
            '@shared': path.resolve(templateRoot, 'shared'),
            '@assets': path.resolve(templateRoot, 'attached_assets'),
          },
        },
        test: {
          name: 'server',
          environment: 'node',
          include: ['server/**/*.test.ts', 'server/**/*.spec.ts'],
          setupFiles: ['./server/vitest.setup.server.ts'],
        },
      },
      {
        plugins: [react()],
        resolve: {
          alias: {
            '@': path.resolve(templateRoot, 'client', 'src'),
            '@shared': path.resolve(templateRoot, 'shared'),
            '@assets': path.resolve(templateRoot, 'attached_assets'),
          },
        },
        test: {
          name: 'client',
          include: ['client/**/*.test.{ts,tsx}', 'client/**/*.spec.{ts,tsx}'],
          setupFiles: ['./vitest.setup.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
