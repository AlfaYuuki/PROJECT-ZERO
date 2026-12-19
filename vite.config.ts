import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/PROJECT-ZERO/',
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    clearMocks: true,
  },
});
