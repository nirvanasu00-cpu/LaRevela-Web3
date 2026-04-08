import '@testing-library/jest-dom'

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})

// Mock IntersectionObserver
const mockIntersectionObserver = jest.fn()
mockIntersectionObserver.prototype.observe = jest.fn()
mockIntersectionObserver.prototype.disconnect = jest.fn()
mockIntersectionObserver.prototype.unobserve = jest.fn()
global.IntersectionObserver = mockIntersectionObserver as any

// Mock ResizeObserver
const mockResizeObserver = jest.fn()
mockResizeObserver.prototype.observe = jest.fn()
mockResizeObserver.prototype.disconnect = jest.fn()
mockResizeObserver.prototype.unobserve = jest.fn()
global.ResizeObserver = mockResizeObserver as any
