import { createConfig, http } from "wagmi"
import { injected } from "wagmi/connectors"
import { sepolia } from "viem/chains"

// Infura 配置
const INFURA_PROJECT_ID = "3bdf99cf6d374ec08c4e4cfb8071ea05"
const INFURA_RPC_URL = `https://sepolia.infura.io/v3/${INFURA_PROJECT_ID}`

console.log('[Wagmi Config] 初始化配置...')
console.log('[Wagmi Config] Infura RPC:', INFURA_RPC_URL)
console.log('[Wagmi Config] Sepolia Chain ID:', sepolia.id)

// 直接使用 Sepolia 作为主链
export const wagmiConfig = createConfig({
  chains: [sepolia],
  connectors: [injected()],
  transports: {
    [sepolia.id]: http(INFURA_RPC_URL)
  }
})

console.log('[Wagmi Config] ✅ 配置完成，使用 Sepolia 测试网')
