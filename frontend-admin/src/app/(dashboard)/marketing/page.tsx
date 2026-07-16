'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { marketingAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Plus, Send, Trash2, Calendar, Bell, Mail, MessageCircle, Smartphone, ShoppingBag, Users } from 'lucide-react'

export default function MarketingPage() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: '', trigger_event: 'birthday', delay_hours: 0,
    notification_type: 'sms', subject: '', message_template: '',
  })

  const { data: drips } = useQuery({
    queryKey: ['marketing-drips'],
    queryFn: () => marketingAPI.drips.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => marketingAPI.drips.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-drips'] })
      setShowForm(false)
      setForm({ name: '', trigger_event: 'birthday', delay_hours: 0, notification_type: 'sms', subject: '', message_template: '' })
      toast.success('Drip campaign created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => marketingAPI.drips.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['marketing-drips'] }); toast.success('Campaign deleted') },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(form)
  }

  const triggerIcons: Record<string, any> = {
    birthday: Calendar, inactivity: Bell, order_placed: ShoppingBag, member_registered: Users,
  }

  const channelIcons: Record<string, any> = {
    sms: Smartphone, email: Mail, whatsapp: MessageCircle, push: Bell,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Marketing Automation</h1>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
          <Plus className="w-4 h-4" /> New Drip Campaign
        </button>
      </div>

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Campaign Name *</label>
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trigger Event</label>
              <select value={form.trigger_event} onChange={e => setForm({ ...form, trigger_event: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                <option value="birthday">Birthday</option>
                <option value="inactivity">Inactivity (7+ days)</option>
                <option value="order_placed">Order Placed</option>
                <option value="member_registered">Member Registered</option>
                <option value="renewal">Membership Renewal</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Delay (hours)</label>
              <input type="number" min="0" value={form.delay_hours} onChange={e => setForm({ ...form, delay_hours: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Channel</label>
              <select value={form.notification_type} onChange={e => setForm({ ...form, notification_type: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none">
                <option value="sms">SMS</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="push">Push Notification</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <input type="text" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Message Template *</label>
              <textarea value={form.message_template} onChange={e => setForm({ ...form, message_template: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none" required
                placeholder="Use {name}, {phone}, {points}, etc. as placeholders" />
            </div>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" disabled={createMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                {createMutation.isPending ? 'Creating...' : 'Create Campaign'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {drips?.map((d: any) => {
          const TriggerIcon = triggerIcons[d.trigger_event] || Calendar
          const ChannelIcon = channelIcons[d.notification_type] || Bell
          return (
            <Card key={d.id} className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TriggerIcon className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">{d.name}</h3>
                </div>
                <button onClick={() => deleteMutation.mutate(d.id)}
                  className="p-1 text-red-400 hover:bg-red-50 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <ChannelIcon className="w-4 h-4 text-gray-400" />
                  <span className="capitalize">{d.notification_type}</span>
                </div>
                <p className="text-xs text-gray-400">Trigger: <span className="capitalize">{d.trigger_event?.replace('_', ' ')}</span></p>
                <p className="text-xs text-gray-400">Delay: {d.delay_hours}h</p>
              </div>
              <div className="mt-3 p-3 bg-gray-50 rounded-lg text-xs text-gray-600">
                {d.message_template?.substring(0, 120)}{d.message_template?.length > 120 ? '...' : ''}
              </div>
              <p className="mt-2 text-xs text-gray-400">{formatDate(d.created_at)}</p>
            </Card>
          )
        })}
        {(!drips || drips.length === 0) && (
          <div className="col-span-full text-center py-12 text-gray-400">
            <Send className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No drip campaigns yet</p>
            <p className="text-xs mt-1">Create automated marketing campaigns triggered by member events</p>
          </div>
        )}
      </div>
    </div>
  )
}
