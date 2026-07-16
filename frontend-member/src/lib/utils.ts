export function formatCurrency(amount: number): string {
  return '৳' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function getCart(): any[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem('member_cart') || '[]') } catch { return [] }
}

export function saveCart(items: any[]) {
  localStorage.setItem('member_cart', JSON.stringify(items))
}

export function getMemberToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('member_token')
}

export function setMemberToken(token: string) {
  localStorage.setItem('member_token', token)
}

export function clearMemberSession() {
  localStorage.removeItem('member_token')
  localStorage.removeItem('member_data')
}

export function getCustomerToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('customer_token')
}

export function setCustomerToken(token: string) {
  localStorage.setItem('customer_token', token)
}

export function getMemberData(): any {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem('member_data') || '{}') } catch { return null }
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-BD', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(date))
}

export function getCartTotal(items: any[]): number {
  return items.reduce((sum, item) => sum + (item.product.member_price || item.product.selling_price) * item.quantity, 0)
}
