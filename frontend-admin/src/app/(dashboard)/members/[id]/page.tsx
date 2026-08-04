'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { membersAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { ArrowLeft, Printer, Download, CheckCircle, User, Phone, Mail, MapPin, CreditCard, Award, ShoppingBag, Calendar, Plus, Minus, DollarSign, History, Star, RefreshCw } from 'lucide-react'
import Image from 'next/image'
import QRCode from 'qrcode.react'
import { toast } from 'sonner'

export default function MemberDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const queryClient = useQueryClient()

  const [pointsModal, setPointsModal] = useState(false)
  const [pointsType, setPointsType] = useState<'add' | 'remove'>('add')
  const [pointsAmount, setPointsAmount] = useState(0)
  const [pointsReason, setPointsReason] = useState('')
  const [creditModal, setCreditModal] = useState(false)
  const [newCreditLimit, setNewCreditLimit] = useState(0)
  const [creditReason, setCreditReason] = useState('')
  const [showPointsLog, setShowPointsLog] = useState(false)
  const [showCreditLog, setShowCreditLog] = useState(false)
  const [payDueModal, setPayDueModal] = useState(false)
  const [payDueAmount, setPayDueAmount] = useState(0)
  const [payDueMethod, setPayDueMethod] = useState('cash')
  const [payDueNotes, setPayDueNotes] = useState('')

  const { data: member, isLoading } = useQuery({
    queryKey: ['member', id],
    queryFn: () => membersAPI.get(id as string).then(r => r.data),
  })

  const { data: pointsLogs } = useQuery({
    queryKey: ['member-points-logs', id],
    queryFn: () => membersAPI.getPointsLogs(id as string).then(r => r.data),
    enabled: showPointsLog,
  })

  const { data: creditLogs } = useQuery({
    queryKey: ['member-credit-logs', id],
    queryFn: () => membersAPI.getCreditLogs(id as string).then(r => r.data),
    enabled: showCreditLog,
  })

  const { data: dues } = useQuery({
    queryKey: ['member-dues', id],
    queryFn: () => membersAPI.getDues(id as string).then(r => r.data),
    enabled: payDueModal,
  })

  const payDueMutation = useMutation({
    mutationFn: (data: any) => membersAPI.payDue(id as string, data),
    onSuccess: (res) => {
      toast.success(res.data.message)
      queryClient.invalidateQueries({ queryKey: ['member', id] })
      queryClient.invalidateQueries({ queryKey: ['member-dues', id] })
      queryClient.invalidateQueries({ queryKey: ['member-credit-logs', id] })
      setPayDueModal(false)
      setPayDueAmount(0)
      setPayDueNotes('')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Payment failed'),
  })

  const addPointsMutation = useMutation({
    mutationFn: (params: any) => membersAPI.addPoints(id as string, params),
    onSuccess: (res) => {
      toast.success(res.data.message)
      queryClient.invalidateQueries({ queryKey: ['member', id] })
      queryClient.invalidateQueries({ queryKey: ['member-points-logs', id] })
      setPointsModal(false)
      setPointsAmount(0)
      setPointsReason('')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateCreditMutation = useMutation({
    mutationFn: (params: any) => membersAPI.updateCredit(id as string, params),
    onSuccess: (res) => {
      toast.success(res.data.message)
      queryClient.invalidateQueries({ queryKey: ['member', id] })
      queryClient.invalidateQueries({ queryKey: ['member-credit-logs', id] })
      setCreditModal(false)
      setCreditReason('')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handlePrint = () => window.print()

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Loading...</div>
  }

  if (!member) {
    return <div className="text-center py-12 text-gray-500">Member not found</div>
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6 print:hidden">
        <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex gap-2">
          <button onClick={() => { setPayDueAmount(member.credit_balance || 0); setPayDueModal(true) }}
            className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm hover:bg-orange-600">
            <DollarSign className="w-4 h-4" /> Collect Due
          </button>
          <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
            <Printer className="w-4 h-4" /> Print
          </button>
          <button onClick={() => router.push(`/members/${id}/card`)}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
            <CreditCard className="w-4 h-4" /> ID Card
          </button>
        </div>
      </div>

      {/* Member Profile Card */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-8 text-white">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center text-3xl font-bold">
              {member.profile_image ? (
                <img src={member.profile_image} alt={member.full_name} className="w-full h-full rounded-full object-cover" />
              ) : (
                member.full_name?.charAt(0) || 'M'
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{member.full_name}</h1>
              <p className="text-blue-200 text-sm">ID: {member.member_id} | Membership: {member.membership_number}</p>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                member.status === 'active' ? 'bg-green-400 text-green-900' :
                member.status === 'pending' ? 'bg-yellow-400 text-yellow-900' : 'bg-red-400 text-red-900'
              }`}>{member.status}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-6 py-4 bg-gray-50 border-b">
          {[
            { icon: Phone, label: 'Phone', value: member.phone },
            { icon: Mail, label: 'Email', value: member.email || '-' },
            { icon: Calendar, label: 'Joined', value: formatDate(member.join_date) },
            { icon: Award, label: 'Points', value: member.loyalty_points },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-lg shadow-sm"><Icon className="w-4 h-4 text-blue-600" /></div>
              <div><p className="text-xs text-gray-500">{label}</p><p className="text-sm font-medium">{value}</p></div>
            </div>
          ))}
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><User className="w-4 h-4" /> Personal Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">NID</span><span>{member.nid_number || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">DOB</span><span>{member.date_of_birth ? formatDate(member.date_of_birth) : '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Gender</span><span className="capitalize">{member.gender || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Occupation</span><span>{member.occupation || '-'}</span></div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><MapPin className="w-4 h-4" /> Address</h3>
            <div className="space-y-2 text-sm">
              <div><span className="text-gray-500">Present:</span><p className="mt-0.5">{member.present_address || '-'}</p></div>
              <div><span className="text-gray-500">Permanent:</span><p className="mt-0.5">{member.permanent_address || '-'}</p></div>
              <div className="flex justify-between"><span className="text-gray-500">District</span><span>{member.district || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Division</span><span>{member.division || '-'}</span></div>
            </div>
          </Card>

          {member.member_card && (
            <Card className="p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Award className="w-4 h-4" /> Membership Card</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">Card Number</span><span className="font-mono">{member.member_card.card_number}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Status</span>
                  <span className={member.member_card.is_active ? 'text-green-600' : 'text-red-600'}>{member.member_card.is_active ? 'Active' : 'Inactive'}</span>
                </div>
                <div className="flex justify-center mt-2">
                  {member.member_card.qr_code_data && <QRCode value={member.member_card.qr_code_data} size={80} />}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Points & Credit Management */}
        <div className="px-6 pb-6 space-y-4">
          {/* Points Management */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2"><Star className="w-4 h-4 text-yellow-500" /> Points Management</h3>
              <div className="flex gap-2">
                <button onClick={() => { setPointsType('add'); setPointsModal(true) }}
                  className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700">
                  <Plus className="w-3 h-3" /> Add Points
                </button>
                <button onClick={() => { setPointsType('remove'); setPointsModal(true) }}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700">
                  <Minus className="w-3 h-3" /> Remove Points
                </button>
                <button onClick={() => setShowPointsLog(!showPointsLog)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 rounded-lg text-xs hover:bg-gray-200">
                  <History className="w-3 h-3" /> {showPointsLog ? 'Hide' : 'Log'}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="p-3 bg-yellow-50 rounded-xl">
                <p className="text-xs text-gray-500">Current Balance</p>
                <p className="text-2xl font-bold text-yellow-600">{member.loyalty_points ?? 0}</p>
              </div>
            </div>
            {showPointsLog && (
              <div className="mt-3 border-t pt-3 max-h-48 overflow-y-auto space-y-2">
                {pointsLogs?.items?.length > 0 ? pointsLogs.items.map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded-lg">
                    <div>
                      <span className={`font-medium ${log.points > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {log.points > 0 ? '+' : ''}{log.points} points
                      </span>
                      <span className="text-gray-400 ml-2">{log.reason}</span>
                    </div>
                    <span className="text-gray-400">{log.created_at ? formatDate(log.created_at) : ''}</span>
                  </div>
                )) : <p className="text-xs text-gray-400 text-center py-2">No points history</p>}
              </div>
            )}
          </Card>

          {/* Credit Management */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2"><DollarSign className="w-4 h-4 text-green-500" /> Credit Management</h3>
              <div className="flex gap-2">
                <button onClick={() => { setNewCreditLimit(member.credit_limit); setCreditModal(true) }}
                  className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700">
                  <RefreshCw className="w-3 h-3" /> Update Limit
                </button>
                <button onClick={() => setShowCreditLog(!showCreditLog)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 rounded-lg text-xs hover:bg-gray-200">
                  <History className="w-3 h-3" /> {showCreditLog ? 'Hide' : 'Log'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              {[
                { label: 'Current Limit', value: formatCurrency(member.credit_limit), color: 'text-blue-600' },
                { label: 'Balance Used', value: formatCurrency(member.credit_balance || 0), color: 'text-orange-600' },
                { label: 'Available', value: formatCurrency((member.credit_limit || 0) - (member.credit_balance || 0)), color: 'text-green-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className={`text-lg font-bold ${color}`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
              <div className="flex justify-between p-2 bg-gray-50 rounded-lg"><span className="text-gray-500">Monthly Contribution</span><span className="font-medium">{formatCurrency(member.monthly_contribution)}</span></div>
              <div className="flex justify-between p-2 bg-gray-50 rounded-lg"><span className="text-gray-500">Total Contribution</span><span className="font-medium">{formatCurrency(member.total_contribution)}</span></div>
              <div className="flex justify-between p-2 bg-gray-50 rounded-lg"><span className="text-gray-500">Total Purchases</span><span className="font-medium">{formatCurrency(member.total_purchases)}</span></div>
              <div className="flex justify-between p-2 bg-gray-50 rounded-lg"><span className="text-gray-500">Purchase Count</span><span className="font-medium">{member.purchase_count || 0}</span></div>
            </div>
            {showCreditLog && (
              <div className="mt-3 border-t pt-3 max-h-48 overflow-y-auto space-y-2">
                {creditLogs?.items?.length > 0 ? creditLogs.items.map((log: any) => (
                  <div key={log.id} className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded-lg">
                    <div>
                      <span className="font-medium text-blue-600">{formatCurrency(log.previous_limit || 0)} → {formatCurrency(log.new_limit)}</span>
                      <span className="text-gray-400 ml-2">{log.reason}</span>
                    </div>
                    <span className="text-gray-400">{log.created_at ? formatDate(log.created_at) : ''}</span>
                  </div>
                )) : <p className="text-xs text-gray-400 text-center py-2">No credit history</p>}
              </div>
            )}
          </Card>
        </div>

        {member.family_members?.length > 0 && (
          <div className="px-6 pb-6">
            <h3 className="font-semibold text-sm mb-3">Family Members</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {member.family_members.map((fm: any) => (
                <div key={fm.id} className="border rounded-lg p-3 text-sm">
                  <p className="font-medium">{fm.name}</p>
                  <p className="text-xs text-gray-500">{fm.relation} | {fm.phone || '-'}</p>
                  {fm.occupation && <p className="text-xs text-gray-400">{fm.occupation}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Points Modal */}
      {pointsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setPointsModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Star className={`w-5 h-5 ${pointsType === 'add' ? 'text-green-500' : 'text-red-500'}`} />
              {pointsType === 'add' ? 'Add Points' : 'Remove Points'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">Current balance: <strong>{member.loyalty_points}</strong> points</p>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Points</label>
                <input type="number" value={pointsAmount} onChange={e => setPointsAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" min={1} />
              </div>
              <div>
                <label className="text-sm text-gray-600">Reason</label>
                <input type="text" value={pointsReason} onChange={e => setPointsReason(e.target.value)}
                  placeholder="e.g. Monthly bonus, Purchase reward"
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setPointsModal(false)} className="flex-1 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                <button onClick={() => addPointsMutation.mutate({
                  points: pointsType === 'add' ? pointsAmount : -pointsAmount,
                  reason: pointsReason || 'Manual adjustment',
                  type: 'manual',
                })}
                  disabled={!pointsAmount || addPointsMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {addPointsMutation.isPending ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Credit Modal */}
      {creditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setCreditModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-blue-500" /> Update Credit Limit
            </h3>
            <p className="text-sm text-gray-500 mb-4">Current limit: <strong>{formatCurrency(member.credit_limit)}</strong></p>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">New Credit Limit</label>
                <input type="number" value={newCreditLimit} onChange={e => setNewCreditLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" min={0} step={100} />
              </div>
              <div>
                <label className="text-sm text-gray-600">Reason</label>
                <input type="text" value={creditReason} onChange={e => setCreditReason(e.target.value)}
                  placeholder="e.g. Increased due to good payment history"
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setCreditModal(false)} className="flex-1 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                <button onClick={() => updateCreditMutation.mutate({
                  credit_limit: newCreditLimit,
                  reason: creditReason || 'Manual adjustment',
                })}
                  disabled={updateCreditMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {updateCreditMutation.isPending ? 'Processing...' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay Due Modal */}
      {payDueModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setPayDueModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-orange-500" /> Collect Due Payment
            </h3>
            <div className="text-sm space-y-2 mb-4">
              <div className="flex justify-between"><span className="text-gray-500">Member</span><span className="font-medium">{member.full_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Credit Balance</span><span className="font-bold text-red-600">{formatCurrency(member.credit_balance || 0)}</span></div>
            </div>

            {dues?.orders?.length > 0 && (
              <div className="mb-4 border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Order</th>
                      <th className="text-right px-3 py-2 font-medium">Total</th>
                      <th className="text-right px-3 py-2 font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dues.orders.map((o: any) => (
                      <tr key={o.id} className="border-t">
                        <td className="px-3 py-2 font-mono">{o.order_number}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(o.total_amount)}</td>
                        <td className="px-3 py-2 text-right font-medium text-red-600">{formatCurrency(o.due_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Payment Amount (৳)</label>
                <input type="number" min="1" step="1" value={payDueAmount || ''} onChange={e => setPayDueAmount(Math.round(Number(e.target.value)))}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-orange-200" />
              </div>
              <div>
                <label className="text-sm text-gray-600">Payment Method</label>
                <select value={payDueMethod} onChange={e => setPayDueMethod(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-orange-200">
                  <option value="cash">Cash</option>
                  <option value="mobile_banking">Mobile Banking</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600">Notes</label>
                <input type="text" value={payDueNotes} onChange={e => setPayDueNotes(e.target.value)}
                  placeholder="e.g. Partial payment at counter" className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-orange-200" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setPayDueModal(false)} className="flex-1 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                <button onClick={() => payDueMutation.mutate({ amount: payDueAmount, payment_method: payDueMethod, notes: payDueNotes })}
                  disabled={!payDueAmount || payDueAmount <= 0 || payDueMutation.isPending}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm hover:bg-orange-600 disabled:opacity-50">
                  {payDueMutation.isPending ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
