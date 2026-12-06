import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

/** Unmount the components and clear storage and stubs after each test. */
function resetTestEnvironment(): void {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
}

afterEach(resetTestEnvironment)
