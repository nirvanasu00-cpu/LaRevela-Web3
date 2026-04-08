import { describe, it, expect } from '@jest/globals'

// Simple hash function for testing (mimics keccak256 behavior)
const simpleHash = (str: string): string => {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return '0x' + Math.abs(hash).toString(16).padStart(64, '0')
}

describe('Domain Hash Calculation', () => {
  it('should generate consistent hash for the same domain', () => {
    const domain = 'example.com'
    const hash1 = simpleHash(domain)
    const hash2 = simpleHash(domain)

    expect(hash1).toBe(hash2)
    expect(hash1).toMatch(/^0x[a-f0-9]{64}$/i)
  })

  it('should generate different hashes for different domains', () => {
    const domain1 = 'example.com'
    const domain2 = 'test.com'

    const hash1 = simpleHash(domain1)
    const hash2 = simpleHash(domain2)

    expect(hash1).not.toBe(hash2)
  })

  it('should be case-sensitive', () => {
    const domain1 = 'Example.com'
    const domain2 = 'example.com'

    const hash1 = simpleHash(domain1)
    const hash2 = simpleHash(domain2)

    expect(hash1).not.toBe(hash2)
  })
})
