'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI, posAPI, membersAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Search, Trash2, Plus, Minus, User, Barcode, ShoppingCart, QrCode } from 'lucide-react'
import BanglaQRPayment from '@/components/BanglaQRPayment'

interface CartItem {
  product_id: string
  name: string
  sku: string
  barcode?: string
  quantity: number
  unit_price: number
  member_price?: number
  discount_percent: number
  total_price: number
  is_member_price: boolean
}

export default function POSPage() {
  const queryClient = useQueryClient()
  const [barcode, setBarcode] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [memberId, setMemberId] = useState('')
  const [memberInfo, setMemberInfo] = useState<any>(null)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [searchTerm, setSearchTerm] = useState('')
  const [scannerActive, setScannerActive] = useState(true)
  const [lastScan, setLastScan] = useState('')
  const [lastOrder, setLastOrder] = useState<any>(null)
  const [showBanglaQR, setShowBanglaQR] = useState(false)
  const [banglaQRAmount, setBanglaQRAmount] = useState(0)
  const [banglaQROrderId, setBanglaQROrderId] = useState('')
  const [showCustomerInfo, setShowCustomerInfo] = useState(false)
  const [customerInfo, setCustomerInfo] = useState({
    name: '', phone: '', email: '', address: '',
    birthday: '', gender: '', notes: '',
  })
  const [customerPhoneSearch, setCustomerPhoneSearch] = useState('')
  const [customerSearchResults, setCustomerSearchResults] = useState<any[]>([])
  const [searchingCustomer, setSearchingCustomer] = useState(false)
  const [cashReceived, setCashReceived] = useState(0)

  // Debounced phone search for existing customers
  useEffect(() => {
    if (customerPhoneSearch.length < 4) {
      setCustomerSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setSearchingCustomer(true)
      try {
        const res = await membersAPI.list({ search: customerPhoneSearch, size: 10 })
        setCustomerSearchResults(res.data.items || [])
      } catch {
        setCustomerSearchResults([])
      } finally {
        setSearchingCustomer(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [customerPhoneSearch])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const barcodeParam = params.get('barcode')
    if (barcodeParam) {
      setBarcode(barcodeParam)
      setTimeout(() => {
        handleBarcodeLookup(barcodeParam)
      }, 500)
    }
  }, [])

  const handleBarcodeLookup = async (code: string) => {
    if (!code.trim()) return
    try {
      const res = await productsAPI.getByBarcode(code.trim())
      addToCart(res.data)
      setLastScan(code)
      setBarcode('')
      toast.success(`Scanned: ${res.data.name}`)
    } catch {
      toast.error(`Product not found for barcode: ${code}`)
    }
  }

  const { data: searchResults } = useQuery({
    queryKey: ['pos-search', searchTerm],
    queryFn: () => productsAPI.list({ search: searchTerm, size: 10 }).then((r) => r.data),
    enabled: searchTerm.length > 1,
  })

  const addToCart = useCallback((product: any, isMemberPrice = false) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total_price: (item.quantity + 1) * (isMemberPrice ? (product.member_price || product.selling_price) : product.selling_price) * (1 - item.discount_percent / 100),
              }
            : item
        )
      }
      const price = isMemberPrice ? (product.member_price || product.selling_price) : product.selling_price
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          quantity: 1,
          unit_price: price,
          member_price: product.member_price,
          discount_percent: 0,
          total_price: price,
          is_member_price: isMemberPrice,
        },
      ]
    })
  }, [])

  const handleBarcodeSearch = async () => {
    if (!barcode.trim()) return
    await handleBarcodeLookup(barcode.trim())
  }

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product_id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId))
  }

  const lookupMember = async (query?: string) => {
    const q = (query || memberId).trim()
    if (!q) return
    try {
      const res = await membersAPI.list({ search: q, size: 5 })
      if (res.data.items?.length > 0) {
        const member = res.data.items[0]
        setMemberInfo(member)
        toast.success(`Member: ${member.full_name}`)
        setCart((prev) => prev.map((item) => ({
          ...item,
          unit_price: item.member_price || item.unit_price,
          is_member_price: true,
          total_price: item.quantity * (item.member_price || item.unit_price),
        })))
        // Auto-fill customer info from member record
        setCustomerInfo((prev) => ({
          ...prev,
          name: member.full_name || prev.name,
          phone: member.phone || prev.phone,
          email: member.email || prev.email,
          address: member.present_address || member.permanent_address || prev.address,
          birthday: member.date_of_birth || prev.birthday,
          gender: member.gender || prev.gender,
        }))
        setShowCustomerInfo(true)
      } else {
        toast.error('Member not found')
      }
    } catch {
      toast.error('Member not found')
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
  const discount = cart.reduce((sum, item) => sum + item.total_price * (item.discount_percent / 100), 0)
  const total = subtotal - discount

  const createOrderMutation = useMutation({
    mutationFn: (data: any) => posAPI.orders.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
      toast.success('Order completed successfully!')
      setCart([])
      setMemberInfo(null)
      setMemberId('')
      setLastOrder(res.data)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Order failed'),
  })

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    if (paymentMethod === 'cash' && cashReceived < total) {
      toast.error('Insufficient cash received')
      return
    }

    const orderData = {
      order_type: 'pos',
      member_id: memberInfo?.id || null,
      customer_name: customerInfo.name || memberInfo?.full_name || 'Walk-in Customer',
      customer_phone: customerInfo.phone || memberInfo?.phone || null,
      customer_email: customerInfo.email || null,
      customer_address: customerInfo.address || null,
      customer_birthday: customerInfo.birthday || null,
      customer_gender: customerInfo.gender || null,
      customer_notes: customerInfo.notes || null,
      payment_method: paymentMethod === 'bangla_qr' ? 'mobile_banking' : paymentMethod,
      items: cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_percent: item.discount_percent,
        is_member_price: item.is_member_price,
      })),
    }

    if (paymentMethod === 'bangla_qr') {
      createOrderMutation.mutate(orderData, {
        onSuccess: (res: any) => {
          setBanglaQROrderId(res.data.id)
          setBanglaQRAmount(total)
          setShowBanglaQR(true)
        }
      })
      return
    }

    createOrderMutation.mutate(orderData)
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      <div className="flex-1 flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSearch()}
              placeholder="Scan barcode or type barcode number..."
              className="w-full pl-10 pr-4 py-3 border-2 rounded-lg text-lg focus:ring-2 focus:ring-blue-500 outline-none"
              autoFocus
            />
            {scannerActive && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-green-600 font-medium">Scanner Ready</span>
              </div>
            )}
            {lastScan && (
              <div className="absolute -bottom-6 left-0 text-xs text-green-600">
                Last scan: {lastScan}
              </div>
            )}
          </div>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && lookupMember()}
              placeholder="Member ID/Phone"
              className="pl-10 pr-4 py-3 border-2 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-60"
            />
          </div>
        </div>
        {lastScan && <div className="h-6" />}

        {memberInfo && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
            <div>
              <span className="font-medium text-green-800">{memberInfo.full_name}</span>
              <span className="text-sm text-green-600 ml-3">Points: {memberInfo.loyalty_points}</span>
            </div>
            <button
              onClick={() => { setMemberInfo(null); setMemberId('') }}
              className="text-sm text-red-600 hover:text-red-800"
            >
              Clear
            </button>
          </div>
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        {searchTerm && searchResults?.items && (
          <Card className="max-h-60 overflow-y-auto">
            {searchResults.items.map((product: any) => (
              <div
                key={product.id}
                onClick={() => { addToCart(product, !!memberInfo); setSearchTerm('') }}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer border-b"
              >
                <div>
                  <p className="font-medium text-sm">{product.name}</p>
                  <p className="text-xs text-gray-400">{product.sku}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatCurrency(product.selling_price)}</p>
                  {product.member_price && <p className="text-xs text-green-600">Member: {formatCurrency(product.member_price)}</p>}
                </div>
              </div>
            ))}
          </Card>
        )}

        <Card className="flex-1 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 py-16">
                <ShoppingCart className="w-16 h-16 mb-4" />
                <p className="text-lg">Cart is empty</p>
                <p className="text-sm">Scan barcode or search products</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium text-gray-600">Product</th>
                    <th className="text-center px-4 py-2 font-medium text-gray-600 w-32">Qty</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-600">Price</th>
                    <th className="text-right px-4 py-2 font-medium text-gray-600">Total</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.product_id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-gray-400">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => updateQuantity(item.product_id, -1)} className="p-1 hover:bg-gray-200 rounded"><Minus className="w-3 h-3" /></button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.product_id, 1)} className="p-1 hover:bg-gray-200 rounded"><Plus className="w-3 h-3" /></button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">{formatCurrency(item.unit_price)}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.quantity * item.unit_price)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => removeItem(item.product_id)} className="p-1 hover:bg-red-100 rounded text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      <div className="w-80 flex flex-col gap-4">
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Order Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Discount</span>
              <span className="text-red-500">-{formatCurrency(discount)}</span>
            </div>
            {memberInfo && (
              <div className="flex justify-between text-xs text-green-600">
                <span>Member Price Applied</span>
              </div>
            )}
            <div className="border-t pt-3">
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowCustomerInfo(!showCustomerInfo)}
            className="w-full mt-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition flex items-center justify-center gap-2"
          >
            <User className="w-4 h-4" />
            {showCustomerInfo ? 'Hide' : 'Add'} Customer Info
          </button>

          {showCustomerInfo && (
            <div className="mt-3 space-y-2">
              {/* Phone search — find existing member/customer by mobile */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Type phone to search existing customer..."
                  value={customerPhoneSearch}
                  onChange={(e) => setCustomerPhoneSearch(e.target.value)}
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg text-sm bg-blue-50 placeholder-blue-400"
                />
                {searchingCustomer && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                )}
                {customerSearchResults.length > 0 && (
                  <div className="absolute z-10 top-full left-0 right-0 bg-white border rounded-lg shadow-lg mt-1 max-h-40 overflow-y-auto">
                    {customerSearchResults.map((m: any) => (
                      <button
                        key={m.id}
                        type="button"
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm border-b last:border-0"
                        onClick={() => {
                          setCustomerInfo({
                            name: m.full_name || '',
                            phone: m.phone || '',
                            email: m.email || '',
                            address: (m.present_address || m.permanent_address || ''),
                            birthday: m.date_of_birth || '',
                            gender: m.gender || '',
                            notes: '',
                          })
                          setCustomerPhoneSearch('')
                          setCustomerSearchResults([])
                          // Also apply member pricing if this is a member
                          if (m.id) {
                            setMemberId(m.phone || m.member_id || '')
                            lookupMember(m.phone || m.member_id)
                          }
                          toast.success(`Found: ${m.full_name}`)
                        }}
                      >
                        <span className="font-medium">{m.full_name}</span>
                        <span className="text-gray-400 ml-2 text-xs">{m.phone}</span>
                        {m.member_id && <span className="text-gray-400 ml-2 text-xs">ID: {m.member_id}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input type="text" placeholder="Name" value={customerInfo.name} onChange={(e) => setCustomerInfo(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input type="text" placeholder="Phone" value={customerInfo.phone} onChange={(e) => setCustomerInfo(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input type="email" placeholder="Email" value={customerInfo.email} onChange={(e) => setCustomerInfo(p => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <input type="text" placeholder="Address" value={customerInfo.address} onChange={(e) => setCustomerInfo(p => ({ ...p, address: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" placeholder="Birthday" value={customerInfo.birthday} onChange={(e) => setCustomerInfo(p => ({ ...p, birthday: e.target.value }))} className="px-3 py-2 border rounded-lg text-sm" />
                <select value={customerInfo.gender} onChange={(e) => setCustomerInfo(p => ({ ...p, gender: e.target.value }))} className="px-3 py-2 border rounded-lg text-sm">
                  <option value="">Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <textarea placeholder="Notes" value={customerInfo.notes} onChange={(e) => setCustomerInfo(p => ({ ...p, notes: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm" rows={2} />
            </div>
          )}

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'cash', label: '💵 Cash' },
                { value: 'bkash', label: '📱 bKash' },
                { value: 'nagad', label: '📱 Nagad' },
                { value: 'rocket', label: '🚀 Rocket' },
                { value: 'bangla_qr', label: '📲 Bangla QR' },
                { value: 'sslcommerz', label: '🔒 SSL Commerz' },
                { value: 'card', label: '💳 Card' },
                { value: 'bank', label: '🏦 Bank' },
                { value: 'member_credit', label: '📋 Credit' },
              ].map((method) => (
                <button
                  key={method.value}
                  onClick={() => setPaymentMethod(method.value)}
                  className={`px-3 py-2 text-sm rounded-lg border transition ${
                    paymentMethod === method.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'cash' && (
            <div className="mt-4 space-y-2">
              <label className="block text-sm font-medium text-gray-700">Cash Received</label>
              <input
                type="number"
                value={cashReceived || ''}
                onChange={(e) => setCashReceived(Number(e.target.value))}
                placeholder="Enter amount"
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              {cashReceived >= total && (
                <div className="flex justify-between text-sm font-medium text-green-600">
                  <span>Change</span>
                  <span>{formatCurrency(cashReceived - total)}</span>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || createOrderMutation.isPending}
            className="w-full mt-4 py-3 bg-green-600 text-white rounded-lg font-medium text-lg hover:bg-green-700 transition disabled:opacity-50"
          >
            {createOrderMutation.isPending ? 'Processing...' : `Pay ${formatCurrency(total)}`}
          </button>

          {lastOrder?.id && (
            <>
              <button
                onClick={() => window.open(`/pos/receipt?id=${lastOrder.id}`, '_blank')}
                className="w-full mt-2 py-2.5 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition"
              >
                🖨️ Print Receipt / Voucher
              </button>
              <button
                onClick={() => window.open(`/pos/receipt?id=${lastOrder.id}&print=1`, '_blank')}
                className="w-full mt-2 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-50 transition"
              >
                📄 Print Voucher
              </button>
            </>
          )}
        </Card>
      </div>

      {/* Bangla QR Modal */}
      {showBanglaQR && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <BanglaQRPayment
              orderId={banglaQROrderId}
              amount={banglaQRAmount}
              onSuccess={(trxId) => {
                setShowBanglaQR(false)
                toast.success('Bangla QR payment received!')
                setCart([])
                setMemberInfo(null)
                setMemberId('')
                setPaymentMethod('cash')
              }}
              onFailed={() => {
                setShowBanglaQR(false)
                toast.error('Payment failed')
              }}
              onCancel={() => {
                setShowBanglaQR(false)
                toast.info('Payment cancelled')
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
