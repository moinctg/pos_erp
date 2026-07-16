'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { currencyAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Plus, RefreshCw, DollarSign, ArrowRight } from 'lucide-react'

export default function CurrencyPage() {
  const queryClient = useQueryClient()
  const [baseCurrency, setBaseCurrency] = useState('BDT')
  const [showForm, setShowForm] = useState(false)
  const [convertFrom, setConvertFrom] = useState('USD')
  const [convertTo, setConvertTo] = useState('BDT')
  const [convertAmount, setConvertAmount] = useState(100)
  const [form, setForm] = useState({ base_currency: 'BDT', target_currency: 'USD', rate: 0 })

  const { data: rates } = useQuery({
    queryKey: ['currency-rates', baseCurrency],
    queryFn: () => currencyAPI.rates.list(baseCurrency).then(r => r.data),
  })

  const { data: conversion } = useQuery({
    queryKey: ['currency-convert', convertFrom, convertTo, convertAmount],
    queryFn: () => currencyAPI.convert(convertFrom, convertTo, convertAmount).then(r => r.data),
    enabled: convertAmount > 0,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => currencyAPI.rates.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currency-rates'] })
      setShowForm(false)
      toast.success('Rate added')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const refreshMutation = useMutation({
    mutationFn: () => currencyAPI.rates.refresh(),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['currency-rates'] }); toast.success('Rates refreshed') },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(form)
  }

  const currencies = ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'JPY', 'CNY', 'AUD', 'CAD', 'SAR']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Multi-Currency</h1>
        <div className="flex gap-2">
          <button onClick={() => refreshMutation.mutate()}
            className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            <RefreshCw className="w-4 h-4" /> Refresh Rates
          </button>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
            <Plus className="w-4 h-4" /> Add Rate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-600" />
            FX Rates <span className="text-xs text-gray-400">(base: {baseCurrency})</span>
          </h3>
          <div className="space-y-2">
            {rates?.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-bold">{r.base}</span>
                  <ArrowRight className="w-3 h-3 text-gray-400" />
                  <span className="font-bold">{r.target}</span>
                </div>
                <div className="text-right">
                  <span className="font-medium">{r.rate.toFixed(4)}</span>
                  <span className="text-xs text-gray-400 ml-2">{r.source}</span>
                </div>
              </div>
            ))}
            {(!rates || rates.length === 0) && (
              <p className="text-center py-8 text-gray-400 text-sm">No rates configured</p>
            )}
          </div>

          {showForm && (
            <form onSubmit={handleCreate} className="mt-4 pt-4 border-t space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <select value={form.base_currency} onChange={e => setForm({ ...form, base_currency: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm outline-none">
                  {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={form.target_currency} onChange={e => setForm({ ...form, target_currency: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm outline-none">
                  {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" step="0.0001" placeholder="Rate" value={form.rate || ''}
                  onChange={e => setForm({ ...form, rate: parseFloat(e.target.value) || 0 })}
                  className="px-3 py-2 border rounded-lg text-sm outline-none" required />
              </div>
              <button type="submit" disabled={createMutation.isPending}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                {createMutation.isPending ? 'Adding...' : 'Add Rate'}
              </button>
            </form>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <ArrowRight className="w-5 h-5 text-green-600" />
            Currency Converter
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <select value={convertFrom} onChange={e => setConvertFrom(e.target.value)}
                className="px-3 py-2 border rounded-lg text-sm outline-none">
                {currencies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={convertTo} onChange={e => setConvertTo(e.target.value)}
                className="px-3 py-2 border rounded-lg text-sm outline-none">
                {currencies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <input type="number" placeholder="Amount" value={convertAmount}
              onChange={e => setConvertAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg text-sm outline-none" />
            {conversion && (
              <div className="p-4 bg-blue-50 rounded-lg text-center">
                <p className="text-sm text-gray-600">{convertAmount} {convertFrom} =</p>
                <p className="text-2xl font-bold text-blue-700">
                  {conversion.converted_amount?.toFixed(2)} {convertTo}
                </p>
                <p className="text-xs text-gray-400 mt-1">Rate: {conversion.rate?.toFixed(4)}</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
