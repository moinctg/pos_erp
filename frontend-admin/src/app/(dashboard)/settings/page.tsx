'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { companiesAPI, settingsAPI } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Building2, Settings as SettingsIcon, Printer, Barcode,
  Save, RefreshCw, Plus, Trash2, Monitor, Smartphone
} from 'lucide-react'

type Tab = 'company' | 'general' | 'pos' | 'barcode'

interface CompanyData {
  id?: string
  code: string
  name: string
  name_bn: string
  legal_name: string
  legal_name_bn: string
  address: string
  address_bn: string
  phone: string
  mobile: string
  email: string
  website: string
  currency: string
  tax_id: string
  bin: string
  logo_url: string
  barcode_format: string
}

export default function SettingsPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('company')

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'company', label: 'Company Setup', icon: Building2 },
    { key: 'general', label: 'General', icon: SettingsIcon },
    { key: 'pos', label: 'POS Machine', icon: Printer },
    { key: 'barcode', label: 'Barcode Scanner', icon: Barcode },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Configure your system, company, POS and barcode settings</p>
      </div>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === key ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {activeTab === 'company' && <CompanySetupTab />}
      {activeTab === 'general' && <GeneralSettingsTab />}
      {activeTab === 'pos' && <POSMachineTab />}
      {activeTab === 'barcode' && <BarcodeScannerTab />}
    </div>
  )
}

function CompanySetupTab() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CompanyData>({
    code: 'BCCM', name: '', name_bn: '', legal_name: '', legal_name_bn: '',
    address: '', address_bn: '', phone: '', mobile: '', email: '',
    website: '', currency: 'BDT', tax_id: '', bin: '', logo_url: '', barcode_format: 'CODE128',
  })
  const [hasCompany, setHasCompany] = useState(false)
  const [logoFile, setLogoFile] = useState<File | null>(null)

  const uploadLogoMutation = useMutation({
    mutationFn: (file: File) => companiesAPI.uploadLogo(form.id!, file),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['default-company'] })
      setLogoFile(null)
      toast.success('Logo uploaded')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Upload failed'),
  })

  const { data: company, isLoading } = useQuery({
    queryKey: ['default-company'],
    queryFn: async () => {
      const res = await companiesAPI.getDefault()
      return res.data
    },
  })

  useEffect(() => {
    if (company) {
      setHasCompany(true)
      setForm({
        id: company.id || '',
        code: company.code || 'BCCM',
        name: company.name || '',
        name_bn: company.name_bn || '',
        legal_name: company.legal_name || '',
        legal_name_bn: company.legal_name_bn || '',
        address: company.address || '',
        address_bn: company.address_bn || '',
        phone: company.phone || '',
        mobile: company.mobile || '',
        email: company.email || '',
        website: company.website || '',
        currency: company.currency || 'BDT',
        tax_id: company.tax_id || '',
        bin: company.bin || '',
        logo_url: company.logo_url || '',
        barcode_format: company.barcode_format || 'CODE128',
      })
    }
  }, [company])

  const updateMutation = useMutation({
    mutationFn: (data: any) => {
      if (hasCompany && form.id) {
        return companiesAPI.update(form.id, data)
      }
      return companiesAPI.create({ ...data, code: form.code || 'BCCM' })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['default-company'] })
      toast.success('Company saved successfully')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to save'),
  })

  const seedMutation = useMutation({
    mutationFn: () => companiesAPI.seed(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['default-company'] })
      setForm(prev => ({ ...prev, id: res.data.id, name: res.data.name, name_bn: res.data.name_bn }))
      setHasCompany(true)
      toast.success('Default company created!')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Seed failed'),
  })

  const handleSave = () => {
    const { id, code, ...data } = form
    updateMutation.mutate(data)
  }

  const updateField = (field: keyof CompanyData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  if (isLoading) return <div className="text-center py-10 text-gray-400">Loading...</div>

  return (
    <div className="space-y-6">
      {!hasCompany && (
        <Card className="p-6 border-blue-200 bg-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-blue-800">No company configured yet</h3>
              <p className="text-sm text-blue-600 mt-1">Create the default company with pre-filled information</p>
            </div>
            <button onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              <RefreshCw className="w-4 h-4" /> {seedMutation.isPending ? 'Creating...' : 'Create Default'}
            </button>
          </div>
        </Card>
      )}

      {hasCompany && form.id && (
        <Card className="p-6">
          <h3 className="font-semibold text-gray-900 border-b pb-2 mb-4">Company Logo (ERP Brand Logo)</h3>
          <div className="flex items-center gap-4">
            {form.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.logo_url} alt="logo" className="h-20 w-20 object-contain border rounded" />
            ) : (
              <div className="h-20 w-20 border rounded flex items-center justify-center text-gray-400 text-xs">No Logo</div>
            )}
            <div className="space-y-2">
              <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="text-sm" />
              <button onClick={() => logoFile && uploadLogoMutation.mutate(logoFile)}
                disabled={!logoFile || uploadLogoMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                {uploadLogoMutation.isPending ? 'Uploading...' : 'Upload Logo'}
              </button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-semibold text-gray-900 border-b pb-2">Company Information (English)</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
            <input value={form.name} onChange={e => updateField('name', e.target.value)}
              className="input-field" placeholder="Barakah Consumers Cloud Mart" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Legal Name</label>
            <input value={form.legal_name} onChange={e => updateField('legal_name', e.target.value)}
              className="input-field" placeholder="Barakah Consumers Cloud Mart" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <textarea value={form.address} onChange={e => updateField('address', e.target.value)}
              className="input-field" rows={3} placeholder="Parade Maidan East Side, Chowkbazar, Chattogram" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input value={form.phone} onChange={e => updateField('phone', e.target.value)}
                className="input-field" placeholder="Phone" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile</label>
              <input value={form.mobile} onChange={e => updateField('mobile', e.target.value)}
                className="input-field" placeholder="Mobile" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input value={form.email} onChange={e => updateField('email', e.target.value)}
                className="input-field" placeholder="info@barakah.cloud" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <input value={form.website} onChange={e => updateField('website', e.target.value)}
                className="input-field" placeholder="https://barakah.cloud" />
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold text-gray-900 border-b pb-2">কোম্পানির তথ্য (বাংলা)</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">কোম্পানির নাম *</label>
            <input value={form.name_bn} onChange={e => updateField('name_bn', e.target.value)}
              className="input-field" placeholder="বারাকাহ কনজ্যুমারস ক্লাউড মার্ট" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">আইনি নাম</label>
            <input value={form.legal_name_bn} onChange={e => updateField('legal_name_bn', e.target.value)}
              className="input-field" placeholder="বারাকাহ কনজ্যুমারস ক্লাউড মার্ট" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ঠিকানা</label>
            <textarea value={form.address_bn} onChange={e => updateField('address_bn', e.target.value)}
              className="input-field" rows={3} placeholder="প্যারেড ময়দান পূর্ব পাশে, টাকশাহ মিয়া জামে মসজিদ সংলগ্ন, চকবাজার, চট্টগ্রাম" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">TIN / Tax ID</label>
              <input value={form.tax_id} onChange={e => updateField('tax_id', e.target.value)}
                className="input-field" placeholder="BIN-123456" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">BIN</label>
              <input value={form.bin} onChange={e => updateField('bin', e.target.value)}
                className="input-field" placeholder="BIN-123456" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
            <input value={form.currency} onChange={e => updateField('currency', e.target.value)}
              className="input-field" placeholder="BDT" />
          </div>
        </Card>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} disabled={updateMutation.isPending}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
          <Save className="w-4 h-4" /> {updateMutation.isPending ? 'Saving...' : 'Save Company'}
        </button>
      </div>
    </div>
  )
}

function GeneralSettingsTab() {
  const queryClient = useQueryClient()
  const [settings, setSettings] = useState<any[]>([])
  const [newKey, setNewKey] = useState('')
  const [newValue, setNewValue] = useState('')
  const [newGroup, setNewGroup] = useState('general')

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await settingsAPI.list()
      return res.data
    },
  })

  useEffect(() => { if (data) setSettings(data) }, [data])

  const updateMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      settingsAPI.update(key, { value }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      toast.success('Setting updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Update failed'),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => settingsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      setNewKey(''); setNewValue('')
      toast.success('Setting created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Create failed'),
  })

  const grouped = settings.reduce((acc: any, s: any) => {
    if (!acc[s.group]) acc[s.group] = []
    acc[s.group].push(s)
    return acc
  }, {} as Record<string, any[]>)

  if (isLoading) return <div className="text-center py-10 text-gray-400">Loading...</div>

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Add New Setting</h3>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">Key</label>
            <input value={newKey} onChange={e => setNewKey(e.target.value)}
              className="input-field" placeholder="setting_key" />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1">Value</label>
            <input value={newValue} onChange={e => setNewValue(e.target.value)}
              className="input-field" placeholder="value" />
          </div>
          <div className="w-40">
            <label className="block text-xs font-medium text-gray-500 mb-1">Group</label>
            <select value={newGroup} onChange={e => setNewGroup(e.target.value)}
              className="input-field">
              <option value="general">General</option>
              <option value="pos">POS</option>
              <option value="payment">Payment</option>
              <option value="notification">Notification</option>
            </select>
          </div>
          <button onClick={() => createMutation.mutate({ key: newKey, value: newValue, group: newGroup })}
            disabled={!newKey || createMutation.isPending}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </Card>

      {Object.entries(grouped).map(([group, items]: [string, any]) => (
        <Card key={group} className="p-6">
          <h3 className="font-semibold text-gray-900 capitalize border-b pb-2 mb-4">{group} Settings</h3>
          <div className="space-y-3">
            {(items as any[]).map((setting: any) => (
              <div key={setting.id} className="flex items-center gap-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700">{setting.label || setting.key}</p>
                  <p className="text-xs text-gray-400">{setting.key}</p>
                </div>
                <input
                  defaultValue={setting.value || ''}
                  onBlur={e => {
                    if (e.target.value !== setting.value) {
                      updateMutation.mutate({ key: setting.key, value: e.target.value })
                    }
                  }}
                  className="input-field w-64 text-sm"
                  placeholder="Value"
                />
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}

function POSMachineTab() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [printerForm, setPrinterForm] = useState({
    name: '', interface: 'usb', port: '', ip_address: '',
    paper_width: 80, character_per_line: 42, is_default: false,
  })
  const [company, setCompany] = useState<any>(null)
  const [receiptHeader, setReceiptHeader] = useState('')
  const [receiptFooter, setReceiptFooter] = useState('')

  const { data: printers, isLoading } = useQuery({
    queryKey: ['printers'],
    queryFn: async () => {
      const res = await settingsAPI.printers.list()
      return res.data
    },
  })

  const { data: companyData } = useQuery({
    queryKey: ['default-company'],
    queryFn: async () => {
      const res = await companiesAPI.getDefault()
      return res.data
    },
  })

  useEffect(() => {
    if (companyData) {
      setCompany(companyData)
      setReceiptHeader(companyData.pos_receipt_header || '')
      setReceiptFooter(companyData.pos_receipt_footer || '')
    }
  }, [companyData])

  const createPrinterMutation = useMutation({
    mutationFn: (data: any) => settingsAPI.printers.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['printers'] })
      setShowForm(false)
      setPrinterForm({ name: '', interface: 'usb', port: '', ip_address: '', paper_width: 80, character_per_line: 42, is_default: false })
      toast.success('Printer added')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deletePrinterMutation = useMutation({
    mutationFn: (id: string) => settingsAPI.printers.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['printers'] })
      toast.success('Printer removed')
    },
  })

  const saveReceiptMutation = useMutation({
    mutationFn: (data: any) => companiesAPI.update(company.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['default-company'] })
      toast.success('Receipt settings saved')
    },
  })

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">POS Printers</h3>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Add Printer
          </button>
        </div>

        {showForm && (
          <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Printer Name</label>
                <input value={printerForm.name} onChange={e => setPrinterForm(p => ({ ...p, name: e.target.value }))}
                  className="input-field text-sm" placeholder="e.g. Main POS Printer" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Interface</label>
                <select value={printerForm.interface} onChange={e => setPrinterForm(p => ({ ...p, interface: e.target.value }))}
                  className="input-field text-sm">
                  <option value="usb">USB</option>
                  <option value="network">Network (IP)</option>
                  <option value="bluetooth">Bluetooth</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {printerForm.interface === 'network' ? 'IP Address' : 'Port'}
                </label>
                <input value={printerForm.interface === 'network' ? printerForm.ip_address : printerForm.port}
                  onChange={e => {
                    if (printerForm.interface === 'network') {
                      setPrinterForm(p => ({ ...p, ip_address: e.target.value }))
                    } else {
                      setPrinterForm(p => ({ ...p, port: e.target.value }))
                    }
                  }}
                  className="input-field text-sm"
                  placeholder={printerForm.interface === 'network' ? '192.168.1.100' : 'USB001'} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Paper Width (mm)</label>
                <input type="number" value={printerForm.paper_width}
                  onChange={e => setPrinterForm(p => ({ ...p, paper_width: parseInt(e.target.value) || 80 }))}
                  className="input-field text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Chars per Line</label>
                <input type="number" value={printerForm.character_per_line}
                  onChange={e => setPrinterForm(p => ({ ...p, character_per_line: parseInt(e.target.value) || 42 }))}
                  className="input-field text-sm" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={printerForm.is_default}
                    onChange={e => setPrinterForm(p => ({ ...p, is_default: e.target.checked }))}
                    className="rounded" />
                  <span className="text-sm text-gray-700">Set as default</span>
                </label>
              </div>
            </div>
            <button onClick={() => createPrinterMutation.mutate(printerForm)}
              disabled={!printerForm.name || createPrinterMutation.isPending}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
              Save Printer
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-6 text-gray-400">Loading printers...</div>
        ) : !printers || printers.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Printer className="w-12 h-12 mx-auto mb-2" />
            <p className="text-sm">No printers configured</p>
          </div>
        ) : (
          <div className="space-y-2">
            {printers.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg"><Printer className="w-5 h-5 text-blue-600" /></div>
                  <div>
                    <p className="font-medium text-sm">{p.name} {p.is_default && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Default</span>}</p>
                    <p className="text-xs text-gray-400">{p.interface} | {p.paper_width}mm | {p.character_per_line} cpl</p>
                  </div>
                </div>
                <button onClick={() => deletePrinterMutation.mutate(p.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Receipt Customization</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Header</label>
            <textarea value={receiptHeader} onChange={e => setReceiptHeader(e.target.value)}
              className="input-field" rows={5}
              placeholder="Company name, address, phone..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Receipt Footer</label>
            <textarea value={receiptFooter} onChange={e => setReceiptFooter(e.target.value)}
              className="input-field" rows={5}
              placeholder="Thank you message, returns policy..." />
          </div>
        </div>
        <button onClick={() => saveReceiptMutation.mutate({ pos_receipt_header: receiptHeader, pos_receipt_footer: receiptFooter })}
          disabled={saveReceiptMutation.isPending}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
          <Save className="w-4 h-4" /> Save Receipt Settings
        </button>
      </Card>
    </div>
  )
}

function BarcodeScannerTab() {
  const queryClient = useQueryClient()
  const [company, setCompany] = useState<any>(null)
  const [format, setFormat] = useState('CODE128')
  const [testBarcode, setTestBarcode] = useState('')

  const { data: companyData } = useQuery({
    queryKey: ['default-company'],
    queryFn: async () => {
      const res = await companiesAPI.getDefault()
      return res.data
    },
  })

  useEffect(() => {
    if (companyData) {
      setCompany(companyData)
      setFormat(companyData.barcode_format || 'CODE128')
    }
  }, [companyData])

  const saveFormatMutation = useMutation({
    mutationFn: () => companiesAPI.update(company.id, { barcode_format: format }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['default-company'] })
      toast.success('Barcode format updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const simulateScan = () => {
    if (!testBarcode.trim()) return
    window.open(`/pos?barcode=${encodeURIComponent(testBarcode.trim())}`, '_self')
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Barcode Format Configuration</h3>
        <div className="max-w-md space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Barcode Format</label>
            <select value={format} onChange={e => setFormat(e.target.value)}
              className="input-field">
              <option value="CODE128">Code 128 (Alphanumeric, recommended)</option>
              <option value="EAN13">EAN-13 (13 digits)</option>
              <option value="EAN8">EAN-8 (8 digits)</option>
              <option value="UPC">UPC-A (12 digits)</option>
              <option value="CODE39">Code 39 (Alphanumeric)</option>
              <option value="QR">QR Code</option>
            </select>
            <p className="text-xs text-gray-400 mt-1">
              {format === 'CODE128' && 'Supports letters, numbers and special characters. Most versatile.'}
              {format === 'EAN13' && 'Standard retail product barcode (13 digits). Used in most stores.'}
              {format === 'EAN8' && 'Compact barcode for small products (8 digits).'}
              {format === 'UPC' && 'North American standard (12 digits).'}
              {format === 'CODE39' && 'Variable length alphanumeric. Used in logistics.'}
              {format === 'QR' && '2D barcode for mobile scanning. Can store more data.'}
            </p>
          </div>
          <button onClick={() => saveFormatMutation.mutate()} disabled={saveFormatMutation.isPending || !company}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
            <Save className="w-4 h-4" /> Save Format
          </button>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Test Barcode Scanner</h3>
        <p className="text-sm text-gray-500 mb-4">
          Type or scan a barcode below to test. The POS page will open with the barcode pre-filled.
        </p>
        <div className="flex gap-3 max-w-md">
          <div className="flex-1 relative">
            <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={testBarcode} onChange={e => setTestBarcode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && simulateScan()}
              className="w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Scan or type barcode..." autoFocus />
          </div>
          <button onClick={simulateScan} disabled={!testBarcode.trim()}
            className="flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
            <Monitor className="w-4 h-4" /> Open in POS
          </button>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Scanner Settings Guide</h3>
        <div className="text-sm text-gray-600 space-y-2">
          <p><strong>USB Scanner:</strong> Most USB barcode scanners act as a keyboard. They type the barcode number followed by "Enter". Our POS page automatically captures this.</p>
          <p><strong>Bluetooth Scanner:</strong> Connect via Bluetooth, then ensure the scanner is in HID (keyboard) mode. The POS will capture scans automatically.</p>
          <p><strong>Mobile Scanner:</strong> Use the member storefront mobile view with camera-based barcode scanning (coming soon).</p>
          <div className="mt-3 p-3 bg-yellow-50 rounded-lg text-yellow-800">
            <p className="font-medium">Tip:</p>
            <p>Configure your physical scanner to append an "Enter" (CR/LF) suffix for automatic detection in POS.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
