import React from 'react'

// Mock all lucide-react icons as simple SVG components
const createMockIcon = (name: string) => {
  const Icon = (props: any) => React.createElement('svg', { ...props, 'data-icon': name })
  Icon.displayName = name
  return Icon
}

export const X = createMockIcon('X')
export const CheckCircle2 = createMockIcon('CheckCircle2')
export const AlertCircle = createMockIcon('AlertCircle')
export const AlertTriangle = createMockIcon('AlertTriangle')
export const Info = createMockIcon('Info')
export const ShieldCheck = createMockIcon('ShieldCheck')
export const Plus = createMockIcon('Plus')
export const Clock = createMockIcon('Clock')
export const Link = createMockIcon('Link')
export const Wallet = createMockIcon('Wallet')
export const Power = createMockIcon('Power')
export const Loader2 = createMockIcon('Loader2')
export const User = createMockIcon('User')

// Export a default object for wildcard imports
export default {
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  ShieldCheck,
  Plus,
  Clock,
  Link,
  Wallet,
  Power,
  Loader2,
  User,
}
