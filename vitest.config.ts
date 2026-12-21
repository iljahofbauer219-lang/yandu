import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['./src/main/__tests__/tempDirSweep.ts'],
    include: [
      'src/main/**/__tests__/**/*.test.ts',
      'src/preload/**/__tests__/**/*.test.ts',
      'src/shared/**/__tests__/**/*.test.ts',
      'src/renderer/**/__tests__/**/*.test.ts',
      'src/renderer/**/__tests__/**/*.test.tsx',
      'server/src/**/__tests__/**/*.test.ts',
      'tools/**/__tests__/**/*.test.ts',
      'packages/**/__tests__/**/*.test.ts'
    ],
    environment: 'node',
    globals: false
  }
})
