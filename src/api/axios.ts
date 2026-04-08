import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://api.larevela.com"

// 创建 Axios 实例
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json"
  },
  // 重要：携带 Cookie（Session 认证）
  withCredentials: true
})

// 请求拦截器：Session Cookie 认证 + CSRF Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    console.log('[API] 请求:', config.method?.toUpperCase(), config.url)
    
    // 对于 POST/PUT/DELETE 请求，尝试添加 CSRF Token
    if (config.method && ['post', 'put', 'delete'].includes(config.method.toLowerCase())) {
      // 从 cookie 中读取 CSRF token（如果存在）
      const csrfToken = getCookie('csrf_token') || getCookie('XSRF-TOKEN')
      if (csrfToken) {
        config.headers['X-CSRF-Token'] = csrfToken
        config.headers['X-XSRF-TOKEN'] = csrfToken
        console.log('[API] 🛡️  添加 CSRF Token')
      }
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 辅助函数：获取 Cookie
function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null
  }
  return null
}

// 响应拦截器：处理错误
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.error('[API] 401 未授权:', error.config?.url)
      localStorage.removeItem("auth_token")
      // 可以触发登出逻辑
    } else if (error.response?.status === 403) {
      console.error('[API] ❌ 403 Forbidden:', error.config?.url)
      console.error('[API] 请求方法:', error.config?.method)
      console.error('[API] 请求数据:', error.config?.data)
      
      // 检查是否有 CSRF Token
      const csrfToken = getCookie('csrf_token') || getCookie('XSRF-TOKEN')
      if (!csrfToken) {
        console.warn('[API] ⚠️  未找到 CSRF Token，可能是导致 403 的原因')
        console.warn('[API] 💡 提示：尝试先访问 GET 接口获取 CSRF Token')
      }
      
      // 检查响应内容
      try {
        const responseData = (error.response.data as any)
        console.error('[API] 响应内容:', responseData)
      } catch (e) {
        // 忽略
      }
    }
    return Promise.reject(error)
  }
)
