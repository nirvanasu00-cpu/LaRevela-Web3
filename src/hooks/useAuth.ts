import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount, useReadContract } from "wagmi"
import { keccak256, stringToBytes } from "viem"
import { 
  authApi, 
  websiteApi, 
  type Website,
  type SendVerificationCodeRequest,
  type VerifyEmailRequest,
  type RegisterRequest,
  type LoginRequest
} from "../api/website"
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../lib/contracts"

// ========== Authentication Hooks ==========

/**
 * Email Authentication Hook
 * LaRevela uses email+password authentication, not wallet address direct login
 */
export function useAuth() {
  const queryClient = useQueryClient()

  // Send verification code
  const sendCodeMutation = useMutation({
    mutationFn: (data: SendVerificationCodeRequest) => authApi.sendVerificationCode(data),
  })

  // Verify email
  const verifyEmailMutation = useMutation({
    mutationFn: (data: VerifyEmailRequest) => authApi.verifyEmail(data),
  })

  // Register account
  const registerMutation = useMutation({
    mutationFn: (data: RegisterRequest) => authApi.register(data),
  })

  // Login (Session Cookie authentication)
  const loginMutation = useMutation({
    mutationFn: async (data: LoginRequest) => {
      const result = await authApi.login(data)
      console.log('[Login] API response:', JSON.stringify(result, null, 2))
      
      if (!result.success || !result.data?.user) {
        throw new Error(`Login failed: ${JSON.stringify(result)}`)
      }
      
      // Session Cookie automatically stored by browser
      console.log('[Login] Login successful, Session Cookie automatically set')
      console.log('[Login] User:', result.data.user.email)
      console.log('[Login] Account:', result.data.account.name)
      console.log('[Login] Account ID:', result.data.account.id)
      
      // Store user info to sessionStorage
      sessionStorage.setItem('is_logged_in', 'true')
      sessionStorage.setItem('user_info', JSON.stringify({
        userId: result.data.user.id,
        email: result.data.user.email,
        accountId: result.data.account.id,
        accountName: result.data.account.name
      }))
      
      return result
    },
    onError: (error: any) => {
      console.error('Login failed:', error)
      if (error.response?.status === 401) {
        console.warn('Incorrect email or password')
      }
    },
    onSuccess: () => {
      // Invalidate website list cache after login success, trigger refetch
      queryClient.invalidateQueries({ queryKey: ["websites"] })
    }
  })

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      // Clear session marker after logout
      sessionStorage.removeItem("is_logged_in")
      // Clear all caches
      queryClient.clear()
    }
  })

  return {
    sendVerificationCode: sendCodeMutation.mutateAsync,
    verifyEmail: verifyEmailMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    isSendingCode: sendCodeMutation.isPending,
    isVerifying: verifyEmailMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error
  }
}

/**
 * Website List Hook
 * Use React Query to manage website list data
 * Note: This API uses Session Cookie authentication
 * 
 * ✅ Important: Verification status is always read from blockchain, not relying on backend database
 */
export function useWebsites() {
  const isLoggedIn = sessionStorage.getItem('is_logged_in') === 'true'
  const { isConnected } = useAccount()

  return useQuery({
    queryKey: ["websites"],
    queryFn: async () => {
      // 1. Get website list from backend API (basic info)
      const websites = await websiteApi.getWebsites()
      console.log('[Website List] Got from backend:', websites.length, 'websites')
      
      // 2. If wallet connected, query each website's verification status from blockchain
      if (isConnected && websites.length > 0) {
        console.log('[Website List] 📡 Syncing verification status from blockchain...')
        
        // Query on-chain status for each website
        const websitesWithChainStatus = await Promise.all(
          websites.map(async (website) => {
            try {
              // Calculate domain hash
              const domainHash = keccak256(stringToBytes(website.domain)) as `0x${string}`
              
              // Call contract isVerified function
              // Note: Here we need to create a temporary readContract call
              const { createPublicClient, http } = await import('viem')
              const { anvil } = await import('viem/chains')
              
              const publicClient = createPublicClient({
                chain: anvil,
                transport: http(import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8545')
              })
              
              const verified = await publicClient.readContract({
                address: CONTRACT_ADDRESS as `0x${string}`,
                abi: CONTRACT_ABI,
                functionName: 'isVerified',
                args: [domainHash]
              })
              
              console.log(`[Website List] 🔍 ${website.domain}: ${verified ? '✅ Verified' : '⏳ Pending'}`)
              
              // If on-chain status differs from backend, use on-chain as source of truth
              if (verified && website.status !== 'verified') {
                console.log(`[Website List] ⚠️  Status mismatch, using on-chain: ${website.domain}`)
                return {
                  ...website,
                  status: 'verified' as const
                }
              }
              
              return website
            } catch (error) {
              console.error(`[Website List] ❌ Query ${website.domain} failed:`, error)
              // Return original data on query failure
              return website
            }
          })
        )
        
        console.log('[Website List] ✅ Blockchain sync completed')
        return websitesWithChainStatus
      }
      
      // When wallet not connected, return backend data directly
      return websites
    },
    // Only fetch when logged in
    enabled: isLoggedIn,
    // Auto refresh every 30 seconds
    refetchInterval: 30000,
    // Refresh when window regains focus
    refetchOnWindowFocus: true,
    // Data expiration time 5 minutes
    staleTime: 5 * 60 * 1000
  })
}

/**
 * Create Website Hook
 */
export function useCreateWebsite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: websiteApi.createWebsite,
    onSuccess: () => {
      // Refresh website list after creation success
      queryClient.invalidateQueries({ queryKey: ["websites"] })
    }
  })
}

/**
 * Delete Website Hook
 */
export function useDeleteWebsite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: websiteApi.deleteWebsite,
    onSuccess: () => {
      // Refresh website list after deletion success
      queryClient.invalidateQueries({ queryKey: ["websites"] })
    }
  })
}

/**
 * Sync Verification Hook
 * Called after on-chain transaction success
 */
export function useSyncVerify() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, txHash }: { id: string; txHash: string }) =>
      websiteApi.syncVerify(id, { txHash }),
    onSuccess: () => {
      // Refresh website list after sync success
      queryClient.invalidateQueries({ queryKey: ["websites"] })
    }
  })
}
