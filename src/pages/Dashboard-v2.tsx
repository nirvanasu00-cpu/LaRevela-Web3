import { ShieldCheck, Plus, CheckCircle2, Clock, Link, Wallet, Power, AlertCircle, Loader2, User, Edit2, X } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi'
import { keccak256, stringToBytes } from 'viem'
import { sepolia } from 'viem/chains'
import { shortAddress } from '../lib/format'
import { useAuth, useWebsites, useCreateWebsite } from '../hooks/useAuth'
import { useVerify } from '../hooks/useVerify'
import { type Website } from '../api/website'

const HARDCODED_EMAIL = 'nirvanasu00@gmail.com'
const HARDCODED_PASSWORD = 'LaRevela@2024Test!'

function Dashboard() {
  // Web3 State Management
  const { address, isConnected, chainId } = useAccount()
  const { connectAsync, connectors, reset } = useConnect()
  const { disconnectAsync } = useDisconnect()
  const { switchChain } = useSwitchChain()

  // Auto-switch to Sepolia network
  useEffect(() => {
    if (isConnected && chainId !== sepolia.id) {
      console.log('[Network] ⚠️  Current network is not Sepolia, switching...')
      console.log('[Network] Current Chain ID:', chainId)
      console.log('[Network] Target Chain ID:', sepolia.id)

      try {
        switchChain({ chainId: sepolia.id })
        console.log('[Network] ✅ Network switch request sent')
      } catch (error) {
        console.error('[Network] ❌ Network switch failed:', error)
      }
    } else if (isConnected && chainId === sepolia.id) {
      console.log('[Network] ✅ Connected to Sepolia')
    }
  }, [isConnected, chainId, switchChain])

  // API Hooks
  const { login } = useAuth()
  const { data: websites = [] } = useWebsites()
  const { mutateAsync: createWebsite, isPending: isCreating } = useCreateWebsite()
  const { status, verifyStep, verifyWebsite } = useVerify()

  // Track currently verifying website ID
  const [verifyingWebsiteId, setVerifyingWebsiteId] = useState<string | null>(null)

  // UI State
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return sessionStorage.getItem('is_logged_in') === 'true'
  })
  const [isWalletConnected, setIsWalletConnected] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingWebsite, setEditingWebsite] = useState<Website | null>(null)
  const [editDisplayName, setEditDisplayName] = useState('')
  const [editPlatform, setEditPlatform] = useState('')
  const [newDomain, setNewDomain] = useState('your-project.com')
  const [newPlatform, setNewPlatform] = useState('shopify')

  // Get current user's account_id from sessionStorage
  const getCurrentAccountId = () => {
    try {
      const userInfo = sessionStorage.getItem('user_info')
      if (userInfo) {
        const user = JSON.parse(userInfo)
        return user.accountId || ''
      }
    } catch (error) {
      console.error('[Create Website] Failed to parse user info:', error)
    }
    return ''
  }

  const currentAccountId = getCurrentAccountId()


  // Login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await login({
        email: HARDCODED_EMAIL,
        password: HARDCODED_PASSWORD,
        remember_me: false
      })
      setIsLoggedIn(true)
    } catch (error) {
      console.error('Login failed:', error)
    }
  }

  // Wallet Connection Handler
  const toggleWallet = async () => {
    if (isWalletConnected) {
      // Disconnect wallet
      try {
        await disconnectAsync()
        setIsWalletConnected(false)
      } catch (error) {
        console.error('Failed to disconnect wallet:', error)
      }
    } else {
      // Connect wallet
      reset()
      const connector = connectors[0]
      if (!connector) return
      try {
        await connectAsync({ connector })
        setIsWalletConnected(true)
      } catch (error) {
        console.error('Failed to connect wallet:', error)
      }
    }
  }

  // Listen to wallet status changes
  useEffect(() => {
    if (isConnected) {
      setIsWalletConnected(true)
    } else {
      setIsWalletConnected(false)
    }
  }, [isConnected])

  // Verify Website
  const handleVerify = async (id: string) => {
    if (!isWalletConnected) return

    const website = websites.find(w => w.id === id)
    if (!website) return

    // Set currently verifying website
    setVerifyingWebsiteId(id)

    try {
      await verifyWebsite(website)
      // 状态由 useVerify Hook 自动管理
    } catch (error) {
      console.error('Verification failed:', error)
    } finally {
      // Clear after verification completes
      setTimeout(() => {
        setVerifyingWebsiteId(null)
      }, 3000)
    }
  }

  // Open Edit Modal
  const handleOpenEditModal = (website: Website) => {
    // Temporarily disable edit feature due to backend PUT endpoint issues
    console.log('⚠️ Edit feature under development - Backend API PUT endpoint under maintenance')
    return

    setEditingWebsite(website)
    // Use domain as default display_name (backend may not store display_name)
    setEditDisplayName(website.domain)
    setEditPlatform(website.platform)
    setIsEditModalOpen(true)
  }

  // Close Edit Modal
  const handleCloseEditModal = () => {
    setIsEditModalOpen(false)
    setEditingWebsite(null)
    setEditDisplayName('')
    setEditPlatform('')
  }

  // Update Website (using PUT method)
  const handleUpdateWebsite = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!editingWebsite) return

    try {
      console.log('[Update Website] 📝 Updating website:', {
        id: editingWebsite.id,
        display_name: editDisplayName.trim(),
        platform: editPlatform.trim()
      })

      // Use PUT method to update website metadata (backend doesn't support PATCH)
      const updates: { display_name?: string; platform?: string } = {}
      if (editDisplayName.trim() !== editingWebsite.domain) {
        updates.display_name = editDisplayName.trim()
      }
      if (editPlatform.trim() !== editingWebsite.platform) {
        updates.platform = editPlatform.trim()
      }

      // If no changes, close directly
      if (Object.keys(updates).length === 0) {
        console.log('[Update Website] ℹ️  No changes')
        handleCloseEditModal()
        return
      }

      // Call PUT API (backend only supports updating display_name and platform)
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}/api/v1/websites/${editingWebsite.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updates)
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error ? JSON.stringify(result.error) : 'Update failed')
      }

      console.log('[Update Website] ✅ Update successful')
      handleCloseEditModal()

      // Refresh website list
      window.location.reload()
    } catch (error: any) {
      console.error('[Update Website] ❌ Update failed:', error)
      alert('Update failed: ' + error.message)
    }
  }

  // Create Website
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDomain.trim() || !newPlatform.trim()) return

    const accountId = getCurrentAccountId()
    if (!accountId) {
      console.error('[Create Website] ❌ Account ID not found, please login again')
      alert('Session expired, please login again')
      return
    }

    try {
      console.log('[Create Website] 📝 Creating website:', {
        domain: newDomain.trim(),
        account_id: accountId,
        platform: newPlatform.trim()
      })

      await createWebsite({
        domain: newDomain.trim(),
        account_id: accountId,  // Use current logged-in user's account_id
        platform: newPlatform.trim()
      })

      console.log('[Create Website] ✅ Created successfully')
      setNewDomain('your-project.com')
      setNewPlatform('shopify')
      setIsCreateModalOpen(false)
    } catch (error: any) {
      console.error('[Create Website] ❌ Creation failed:', error)

      // Show friendly error message
      if (error.response?.status === 403) {
        alert('Permission error: Please confirm you are logged in and account is valid')
      } else if (error.response?.data?.error) {
        alert('Creation failed: ' + JSON.stringify(error.response.data.error))
      } else {
        alert('Creation failed: ' + error.message)
      }
    }
  }

  // If not logged in, show login page
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
        <div className="w-full max-w-md bg-white p-10 rounded-[2.5rem] shadow-2xl animate-fade-in text-center">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mb-6 mx-auto shadow-lg shadow-indigo-100">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-black mb-2">LaRevela</h1>
          <p className="text-slate-400 text-sm mb-8">Please login to manage your website verification assets</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              required
              defaultValue={HARDCODED_EMAIL}
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 font-bold"
            />
            <input
              type="password"
              required
              defaultValue={HARDCODED_PASSWORD}
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 font-bold"
            />
            <button
              type="submit"
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-50 hover:bg-indigo-700 transition-all"
            >
              Enter System
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Logged in, show main interface
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-slate-200 h-24">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
              <ShieldCheck size={24} />
            </div>
            <h1 className="text-xl font-black tracking-tight">LaRevela</h1>
          </div>

          {/* Unified Identity Card */}
          <div className={`flex items-center gap-4 p-2 pl-5 rounded-3xl border transition-all ${isWalletConnected ? 'bg-emerald-50/50 border-emerald-100' : 'bg-white border-slate-200'}`}>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Account</span>
                <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                <span className="text-xs font-bold text-slate-700 leading-none">{HARDCODED_EMAIL}</span>
              </div>

              <div className="mt-1.5">
                {isWalletConnected ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                      <span className="text-[11px] font-mono font-bold text-emerald-600">{shortAddress(address!)}</span>
                    </div>
                    <div className="w-px h-3 bg-emerald-200"></div>
                    <span className="text-[10px] font-black text-emerald-500 uppercase">US$1,010.77</span>
                  </div>
                ) : (
                  <button
                    onClick={toggleWallet}
                    className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1 hover:text-indigo-700 transition-colors"
                  >
                    <Link size={10} /> Bind Web3 Wallet
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shadow-sm">
                {isWalletConnected ? (
                  <Wallet size={20} className="text-emerald-500" />
                ) : (
                  <User size={20} className="text-slate-400" />
                )}
              </div>
              {isWalletConnected && (
                <button
                  onClick={toggleWallet}
                  className="w-8 h-8 rounded-xl bg-white border border-emerald-100 flex items-center justify-center text-emerald-400 hover:text-rose-500 hover:border-rose-100 transition-all shadow-sm"
                >
                  <Power size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Status Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Hosted Websites</p>
            <h3 className="text-4xl font-black">{websites.length}</h3>
          </div>
          <div className="bg-indigo-600 p-8 rounded-[2rem] shadow-xl shadow-indigo-100">
            <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-2">Verified On-Chain</p>
            <h3 className="text-4xl font-black text-white">{websites.filter(s => s.status === 'verified').length}</h3>
          </div>
          <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Wallet Status</p>
            <h3 className={`text-xl font-black ${isWalletConnected ? 'text-emerald-500' : 'text-slate-300'}`}>
              {isWalletConnected ? 'Ready' : 'Disconnected'}
            </h3>
            {isWalletConnected && chainId && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Network:</span>
                <span className="text-xs font-black text-indigo-600">
                  {chainId === sepolia.id ? 'Sepolia Testnet' : `Chain ID: ${chainId}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Business List */}
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl shadow-slate-50 overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-2xl font-black tracking-tight">Domain Ownership Management</h2>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase flex items-center gap-2 shadow-lg shadow-indigo-50 transition-all"
            >
              <Plus size={18} /> Add Domain
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-left">Domain</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-left">Status</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {websites.map((site) => (
                  <tr key={site.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">{site.domain}</span>
                        <span className="text-[10px] text-slate-400 mt-1 font-mono">
                          {keccak256(stringToBytes(site.domain))}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      {site.status === 'verified' ? (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase border border-emerald-100 flex items-center gap-1 w-fit">
                          <CheckCircle2 size={10} /> 已验证
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-black uppercase border border-amber-100 flex items-center gap-1 w-fit">
                          <Clock size={10} /> 待验证
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Edit Button */}
                        <button
                          onClick={() => handleOpenEditModal(site)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 transition-all"
                          title="Edit website info"
                        >
                          <Edit2 size={14} />
                        </button>

                        {site.status === 'pending' ? (
                          <button
                            onClick={() => handleVerify(site.id)}
                            disabled={(status !== 'IDLE' && verifyingWebsiteId === site.id) || !isWalletConnected}
                            className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${!isWalletConnected ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : (status !== 'IDLE' && verifyingWebsiteId === site.id) ? 'bg-indigo-50 text-indigo-400' : 'bg-slate-900 text-white hover:bg-indigo-600'}`}
                          >
                            {status !== 'IDLE' && verifyingWebsiteId === site.id ? (
                              <span className="flex items-center gap-2 uppercase">
                                <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                                {verifyStep}
                              </span>
                            ) : 'Start Verification'}
                          </button>
                        ) : (
                          <div className="text-emerald-500 font-black text-[10px] uppercase flex items-center justify-end gap-1">
                            <ShieldCheck size={14} /> Protected
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Create Website Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl">
            <div className="p-10">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Register New Website</h3>
              <p className="text-slate-400 font-medium mb-8">Enter website information. After creation, you need to pay verification fee via Web3 wallet.</p>
              <form onSubmit={handleCreate}>
                {/* Domain Input */}
                <div className="mb-6">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Domain Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. your-project.com"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    disabled={isCreating}
                    className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-700 font-bold disabled:opacity-50"
                  />
                </div>
                {/* Platform Selection */}
                <div className="mb-8">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Platform</label>
                  <select
                    required
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value)}
                    disabled={isCreating}
                    className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-slate-700 font-bold disabled:opacity-50 appearance-none"
                  >
                    <option value="shopify">Shopify</option>
                    <option value="woocommerce">WooCommerce</option>
                    <option value="magento">Magento</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    disabled={isCreating}
                    className="flex-1 px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl text-xs font-black uppercase transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 px-6 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isCreating ? <Loader2 size={16} className="animate-spin" /> : null}
                    {isCreating ? 'Creating...' : 'Confirm Creation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Wallet Binding Prompt */}
      {!isWalletConnected && (
        <div className="fixed bottom-8 right-8 bg-slate-900 text-white p-6 rounded-[2rem] shadow-2xl flex flex-col gap-3 animate-fade-in border border-slate-700 max-w-xs">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertCircle size={20} />
            <span className="text-xs font-black uppercase tracking-widest">Wallet Binding Required</span>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Your account is not bound to on-chain identity yet. Domain ownership verification is unavailable.</p>
          <button
            onClick={toggleWallet}
            className="bg-white text-slate-900 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-colors"
          >
            Bind Now
          </button>
        </div>
      )}

      {/* Edit Website Modal */}
      {isEditModalOpen && editingWebsite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl">
            <div className="p-10">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Edit Website Info</h3>
                <button
                  onClick={handleCloseEditModal}
                  className="p-2 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>
              <p className="text-slate-400 font-medium mb-8">Update website metadata using PUT method (display name and platform)</p>
              <form onSubmit={handleUpdateWebsite}>
                {/* Display Name Input */}
                <div className="mb-6">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Display Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. My Store"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-colors"
                  />
                  <p className="text-xs text-slate-400 mt-2">Note: Backend does not support modifying domain, only display name</p>
                </div>

                {/* Platform Selection */}
                <div className="mb-8">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Platform</label>
                  <select
                    value={editPlatform}
                    onChange={(e) => setEditPlatform(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-colors appearance-none cursor-pointer"
                  >
                    <option value="shopify">Shopify</option>
                    <option value="wordpress">WordPress</option>
                    <option value="custom">Custom</option>
                    <option value="wix">Wix</option>
                    <option value="squarespace">Squarespace</option>
                  </select>
                </div>

                {/* Button Group */}
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={handleCloseEditModal}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-50 hover:bg-indigo-700 transition-all"
                  >
                    Save Changes (PUT)
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
