/**
 * 格式化地址为短格式显示
 * @param address 完整的以太坊地址
 * @returns 短地址格式，如 "0x718B...FC73"
 */
export function shortAddress(address?: string | null, chars = 4): string {
  if (!address) return ""
  if (address.length < chars * 2 + 2) return address
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`
}

/**
 * 格式化数字，添加千分位分隔符
 */
export function formatNumber(num: number): string {
  return num.toLocaleString("zh-CN")
}
