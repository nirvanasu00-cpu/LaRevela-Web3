import { apiClient } from "./axios"

export interface Website {
  id: string
  domain: string
  account_id: string
  platform: string
  status: "pending" | "verified"
  txHash?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CreateWebsiteRequest {
  account_id: string
  domain: string
  platform: string
}

export interface UpdateWebsiteRequest {
  domain?: string
  platform?: string
  status?: "pending" | "verified"
}

export interface PatchWebsiteRequest {
  domain?: string
  platform?: string
}

export interface WebsiteListItem {
  id: string
  domain: string
  account_id: string
  platform: string
  status: "pending" | "verified"
  txHash?: string | null
  createdAt: string
  updatedAt?: string
}

export interface PaginationMeta {
  total: number
  limit: number
  offset: number
  has_more: boolean
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  error?: Record<string, string> | null
}

export interface VerifySyncRequest {
  txHash: string
}

// ========== Authentication API ==========

export interface SendVerificationCodeRequest {
  email: string
  plan?: string
}

export interface VerifyEmailRequest {
  email: string
  verification_id: string
  verification_code: string
}

export interface RegisterRequest {
  verification_token: string
  password: string
  accept_terms: boolean
}

export interface LoginRequest {
  email: string
  password: string
  remember_me?: boolean
}

export interface LoginResponse {
  success: boolean
  data: {
    user: {
      id: string
      email: string
      name: string
    }
    account: {
      id: string
      name: string
    }
    subscription?: any
  }
}

/**
 * Authentication related API
 * Note: LaRevela uses email+password authentication, not wallet address direct login
 */
export const authApi = {
  /**
   * Send verification code
   */
  async sendVerificationCode(data: SendVerificationCodeRequest): Promise<{ verification_id: string }> {
    const response = await apiClient.post("/api/v1/auth/send-verification-code", data)
    return response.data
  },

  /**
   * Verify email to get verification_token
   */
  async verifyEmail(data: VerifyEmailRequest): Promise<{ verification_token: string }> {
    const response = await apiClient.post("/api/v1/auth/verify-email", data)
    return response.data
  },

  /**
   * Register account
   */
  async register(data: RegisterRequest): Promise<void> {
    const response = await apiClient.post("/api/v1/auth/register", data)
    return response.data
  },

  /**
   * Login to get Session Cookie
   * Response format: { success, data: { user, account, subscription } }
   */
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await apiClient.post("/api/v1/auth/login", data)
    return response.data
  },

  async logout(): Promise<void> {
    const response = await apiClient.post("/api/v1/auth/logout")
    return response.data
  }
}

// ========== Website API ==========

/**
 * Website Management API
 */
export const websiteApi = {
  /**
   * Get user's website list
   * Response format: { success, data: WebsiteListItem[], pagination, error? }
   */
  async getWebsites(params?: { limit?: number; offset?: number }): Promise<WebsiteListItem[]> {
    const response = await apiClient.get("/api/v1/websites", { params })
    // API returns { success, data: [], pagination }
    const envelope = response.data
    return envelope.data || []
  },

  /**
   * Create new website
   * Request format: { account_id, domain, platform }
   * Response format: { success, data: Website, error? }
   */
  async createWebsite(data: CreateWebsiteRequest): Promise<Website> {
    const response = await apiClient.post("/api/v1/websites", data)
    // API 返回 { success, data: Website }
    const envelope = response.data
    if (!envelope.success) {
      throw new Error(envelope.error ? JSON.stringify(envelope.error) : 'Creation failed')
    }
    return envelope.data
  },

  /**
   * Delete website
   */
  async deleteWebsite(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/websites/${id}`)
  },

  /**
   * Update website info (full update)
   * Use PUT method, requires all required fields
   * Request format: { account_id, domain, platform }
   * Response format: { success, data: Website, error? }
   */
  async updateWebsite(id: string, data: UpdateWebsiteRequest): Promise<Website> {
    const response = await apiClient.put(`/api/v1/websites/${id}`, data)
    const envelope = response.data
    if (!envelope.success) {
      throw new Error(envelope.error ? JSON.stringify(envelope.error) : 'Update failed')
    }
    return envelope.data
  },

  /**
   * Partial update website info
   * Use PATCH method, only provide fields that need updating
   * Request format: { domain?, platform? }
   * Response format: { success, data: Website, error? }
   */
  async patchWebsite(id: string, data: PatchWebsiteRequest): Promise<Website> {
    const response = await apiClient.patch(`/api/v1/websites/${id}`, data)
    const envelope = response.data
    if (!envelope.success) {
      throw new Error(envelope.error ? JSON.stringify(envelope.error) : 'Update failed')
    }
    return envelope.data
  },

  /**
   * Sync on-chain verification status
   */
  async syncVerify(id: string, data: VerifySyncRequest): Promise<Website> {
    const response = await apiClient.post(
      `/api/v1/websites/${id}/sync-verify`,
      data
    )
    return response.data
  }
}
