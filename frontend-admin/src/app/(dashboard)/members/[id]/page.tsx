'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { membersAPI } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { ArrowLeft, Printer, Download, CheckCircle, User, Phone, Mail, MapPin, CreditCard, Award, ShoppingBag, Calendar } from 'lucide-react'
import Image from 'next/image'
import QRCode from 'qrcode.react'

export default function MemberDetailPage() {
  const { id } = useParams()
  const router = useRouter()

  const { data: member, isLoading } = useQuery({
    queryKey: ['member', id],
    queryFn: () => membersAPI.get(id as string).then(r => r.data),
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

          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4" /> Financial</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Credit Limit</span><span className="font-medium">{formatCurrency(member.credit_limit)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Monthly Contribution</span><span>{formatCurrency(member.monthly_contribution)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total Contribution</span><span>{formatCurrency(member.total_contribution)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total Purchases</span><span>{formatCurrency(member.total_purchases)}</span></div>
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
    </div>
  )
}
