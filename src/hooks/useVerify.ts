import { useState, useEffect, useCallback } from "react"
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi"
import { useQueryClient } from "@tanstack/react-query"
import { keccak256, stringToBytes } from "viem"

import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../lib/contracts"
import { type Website } from "../api/website"

export type VerifyState = 'IDLE' | 'SIGNING' | 'CONFIRMING' | 'SYNCING' | 'SUCCESS' | 'ERROR'

interface UseVerifyResult {
  status: VerifyState
  verifyStep: string
  txHash?: string
  error?: string
  verifyWebsite: (website: Website) => Promise<void>
  cancelVerify: () => void
}

/**
 * On-Chain Verification Hook - Web2.5 State Machine Implementation
 * Based on v2.md business logic: IDLE -> SIGNING -> CONFIRMING -> SYNCING -> SUCCESS
 */
export function useVerify(): UseVerifyResult {
  const { address } = useAccount()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<VerifyState>('IDLE')
  const [txHash, setTxHash] = useState<string>()
  const [error, setError] = useState<string>()
  const [currentWebsiteId, setCurrentWebsiteId] = useState<string>()
  const [currentDomainHash, setCurrentDomainHash] = useState<`0x${string}`>()

  // Contract write hook (Wagmi v2)
  const { writeContractAsync, data: hash, isPending } = useWriteContract()

  // Listen to transaction confirmation
  const { isLoading: isConfirming, isSuccess: txConfirmed } = useWaitForTransactionReceipt({
    hash: hash as `0x${string}` | undefined
  })

  // Read contract isVerified status
  const { data: isVerifiedOnChain, refetch: refetchVerification } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'isVerified',
    args: currentDomainHash ? [currentDomainHash] : undefined,
    query: {
      enabled: false // Don't auto query by default, trigger manually
    }
  })

  /**
   * Verify on-chain status and sync frontend
   * Call contract isVerified() function to confirm verification status
   */
  const verifyOnChainAndSync = useCallback(async (hash: string, websiteId: string) => {
    try {
      console.log('[Verification] ✅ On-chain transaction confirmed, querying contract status...')

      // Read verification status from chain
      const { data: verified } = await refetchVerification()

      console.log('[Verification] 🔍 Contract isVerified returned:', verified)

      if (verified === true) {
        console.log('[Verification] ✅ On-chain verification successful, updating frontend cache')

        // Update website list in React Query cache
        queryClient.setQueryData(['websites'], (oldData: Website[] | undefined) => {
          if (!oldData) return oldData

          return oldData.map(website => {
            if (website.id === websiteId) {
              console.log('[Verification] 📝 Updating website cache:', website.domain)
              return {
                ...website,
                status: 'verified' as const,
                txHash: hash
              }
            }
            return website
          })
        })

        setStatus('SUCCESS')

        // Reset status after 3 seconds
        setTimeout(() => {
          setStatus('IDLE')
          setTxHash(undefined)
          setCurrentWebsiteId(undefined)
          setCurrentDomainHash(undefined)
        }, 3000)
      } else {
        console.error('[Verification] ❌ On-chain verification failed: isVerified returned false')
        setStatus('ERROR')
        setError('On-chain verification failed, please retry')
      }
    } catch (err: any) {
      console.error('[Verification] ❌ Failed to query contract status:', err)
      setStatus('ERROR')
      setError('Failed to query verification status: ' + err.message)
    }
  }, [queryClient, refetchVerification])

  // State machine logic: automatically transition based on Wagmi state
  useEffect(() => {
    if (isPending) {
      setStatus('SIGNING')
    } else if (hash && isConfirming) {
      setTxHash(hash)
      setStatus('CONFIRMING')
    } else if (txConfirmed && currentWebsiteId && currentDomainHash && hash) {
      setStatus('SYNCING')
      verifyOnChainAndSync(hash as string, currentWebsiteId)
    }
  }, [isPending, hash, isConfirming, txConfirmed, currentWebsiteId, currentDomainHash, verifyOnChainAndSync])

  /**
   * Execute on-chain verification
   */
  const verifyWebsite = async (website: Website) => {
    console.log('[Verification] Starting verification:', website)
    console.log('[Verification] Contract address:', CONTRACT_ADDRESS)

    if (!address) {
      console.error('[Verification] Wallet not connected')
      throw new Error("Please connect wallet first")
    }

    setStatus('IDLE')
    setError(undefined)
    setCurrentWebsiteId(website.id)

    try {
      // 1. Calculate domain hash (using Viem)
      const domainHash = keccak256(stringToBytes(website.domain)) as `0x${string}`
      console.log('[Verification] Domain:', website.domain)
      console.log('[Verification] Domain hash:', domainHash)

      // Save current domain hash for later query
      setCurrentDomainHash(domainHash)

      // 2. Trigger contract call (pay 0.01 ETH)
      const verificationFee = BigInt(0.01 * 1e18) // 0.01 ETH in Wei
      console.log('[Verification] Verification fee:', verificationFee.toString(), 'wei')

      console.log('[Verification] Calling contract...')
      await writeContractAsync({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: CONTRACT_ABI,
        functionName: "verifyWebsite",
        args: [domainHash],
        value: verificationFee
      })

      console.log('[Verification] Contract call successful, waiting for transaction confirmation...')
      // Note: State transitions will be handled automatically by useEffect
    } catch (err: any) {
      console.error('[Verification] Failed:', err)
      console.error('[Verification] Error details:', err.shortMessage || err.message)
      setStatus('ERROR')
      setError(err.shortMessage || err.message)
      setCurrentWebsiteId(undefined)
      throw err
    }
  }

  /**
   * Cancel verification
   */
  const cancelVerify = () => {
    setStatus('IDLE')
    setTxHash(undefined)
    setError(undefined)
    setCurrentWebsiteId(undefined)
  }

  // Map status to display text
  const verifyStepMap: Record<VerifyState, string> = {
    IDLE: '',
    SIGNING: 'Please sign in wallet...',
    CONFIRMING: 'Waiting for block confirmation...',
    SYNCING: 'Syncing on-chain data...',
    SUCCESS: 'Verification successful!',
    ERROR: error || 'Verification failed'
  }

  return {
    status,
    verifyStep: verifyStepMap[status],
    txHash,
    error,
    verifyWebsite,
    cancelVerify
  }
}
