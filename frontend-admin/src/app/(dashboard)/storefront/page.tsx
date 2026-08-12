'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { storefrontAPI, productsAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import {
  Plus, Image as ImageIcon, Trash2, Save, Zap, Flame, Layers,
  ToggleLeft, ToggleRight, ShoppingBag,
} from 'lucide-react'

export default function StorefrontPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'banners' | 'flash'>('banners')

  // ---- Banners state ----
  const [showBannerForm, setShowBannerForm] = useState(false)
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null)
  const [bannerForm, setBannerForm] = useState({
    section: 'hero', title: '', subtitle: '', cta_text: '', link: '',
    bg: '', accent: '', emoji: '', decor_emojis: '', is_active: true, sort_order: 0,
  })

  // ---- Flash sale state ----
  const [showFlashForm, setShowFlashForm] = useState(false)
  const [flashForm, setFlashForm] = useState({ ends_at: '', is_active: true })
  const [itemForm, setItemForm] = useState({ product_id: '', flash_price: '', stock: 0, total_stock: 0 })
  const [showItemForm, setShowItemForm] = useState(false)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)

  const { data: banners } = useQuery({
    queryKey: ['storefront-banners'],
    queryFn: () => storefrontAPI.banners.list().then(r => r.data),
  })

  const { data: flashSale } = useQuery({
    queryKey: ['storefront-flash'],
    queryFn: () => storefrontAPI.flashSale.get().then(r => r.data).catch(() => null),
  })

  const { data: products } = useQuery({
    queryKey: ['products-for-flash'],
    queryFn: () => productsAPI.list({ size: 300 }).then(r => r.data),
  })

  // ---- Banner mutations ----
  const createBanner = useMutation({
    mutationFn: (data: any) => storefrontAPI.banners.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
      setShowBannerForm(false); resetBannerForm()
      toast.success('Banner created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateBanner = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => storefrontAPI.banners.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
      setShowBannerForm(false); setEditingBannerId(null); resetBannerForm()
      toast.success('Banner updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteBanner = useMutation({
    mutationFn: (id: string) => storefrontAPI.banners.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['storefront-banners'] }); toast.success('Banner deleted') },
  })

  const toggleBanner = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      storefrontAPI.banners.update(id, { is_active }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['storefront-banners'] }); toast.success('Updated') },
  })

  const resetBannerForm = () => {
    setBannerForm({
      section: 'hero', title: '', subtitle: '', cta_text: '', link: '',
      bg: '', accent: '', emoji: '', decor_emojis: '', is_active: true, sort_order: 0,
    })
  }

  const handleBannerSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      ...bannerForm,
      decor_emojis: bannerForm.decor_emojis.split(',').map((s: string) => s.trim()).filter(Boolean),
      sort_order: Number(bannerForm.sort_order) || 0,
    }
    if (editingBannerId) updateBanner.mutate({ id: editingBannerId, data: payload })
    else createBanner.mutate(payload)
  }

  const handleEditBanner = (b: any) => {
    setEditingBannerId(b.id)
    setBannerForm({
      section: b.section || 'hero', title: b.title || '', subtitle: b.subtitle || '',
      cta_text: b.cta_text || '', link: b.link || '', bg: b.bg || '', accent: b.accent || '',
      emoji: b.emoji || '', decor_emojis: (b.decor_emojis || []).join(','),
      is_active: b.is_active, sort_order: b.sort_order || 0,
    })
    setShowBannerForm(true)
  }

  // ---- Flash sale mutations ----
  const createFlash = useMutation({
    mutationFn: (data: any) => storefrontAPI.flashSale.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-flash'] })
      setShowFlashForm(false)
      toast.success('Flash sale created — now add products')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateFlash = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => storefrontAPI.flashSale.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['storefront-flash'] }); toast.success('Flash sale updated') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteFlash = useMutation({
    mutationFn: (id: string) => storefrontAPI.flashSale.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['storefront-flash'] }); toast.success('Flash sale deleted') },
  })

  const addItem = useMutation({
    mutationFn: ({ configId, data }: { configId: string; data: any }) =>
      storefrontAPI.flashSale.addItem(configId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-flash'] })
      setShowItemForm(false); setEditingItemId(null)
      setItemForm({ product_id: '', flash_price: '', stock: 0, total_stock: 0 })
      toast.success('Flash item added')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const updateItem = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => storefrontAPI.flashSale.updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-flash'] })
      setShowItemForm(false); setEditingItemId(null)
      setItemForm({ product_id: '', flash_price: '', stock: 0, total_stock: 0 })
      toast.success('Flash item updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const deleteItem = useMutation({
    mutationFn: (id: string) => storefrontAPI.flashSale.deleteItem(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['storefront-flash'] }); toast.success('Item removed') },
  })

  const handleItemSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!flashSale) { toast.error('Create a flash sale first'); return }
    const data = {
      product_id: itemForm.product_id,
      flash_price: parseFloat(itemForm.flash_price) || undefined,
      stock: Number(itemForm.stock) || 0,
      total_stock: Number(itemForm.total_stock) || 0,
    }
    if (editingItemId) updateItem.mutate({ id: editingItemId, data })
    else addItem.mutate({ configId: flashSale.id, data })
  }

  const sectionLabels: Record<string, string> = {
    hero: 'Hero Banner', hot_sale: 'Hot Sale', info: 'Dynamic Info',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Storefront Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage hero banners, hot sale &amp; flash sale shown on the member storefront</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('banners')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === 'banners' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}
        >
          <ImageIcon className="w-4 h-4 inline mr-1" /> Banners / Hot Sale
        </button>
        <button
          onClick={() => setTab('flash')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === 'flash' ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}
        >
          <Zap className="w-4 h-4 inline mr-1" /> Flash Sale
        </button>
      </div>

      {tab === 'banners' && (
        <>
          <div className="flex justify-end">
            <button
              onClick={() => { setShowBannerForm(!showBannerForm); setEditingBannerId(null); resetBannerForm() }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> {showBannerForm ? 'Cancel' : 'Add Banner'}
            </button>
          </div>

          {showBannerForm && (
            <Card className="p-6">
              <form onSubmit={handleBannerSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                  <select value={bannerForm.section} onChange={e => setBannerForm({ ...bannerForm, section: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="hero">Hero Banner</option>
                    <option value="hot_sale">Hot Sale</option>
                    <option value="info">Dynamic Info</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                  <input type="text" value={bannerForm.title} onChange={e => setBannerForm({ ...bannerForm, title: e.target.value })} required className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
                  <input type="text" value={bannerForm.subtitle} onChange={e => setBannerForm({ ...bannerForm, subtitle: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CTA Text</label>
                  <input type="text" value={bannerForm.cta_text} onChange={e => setBannerForm({ ...bannerForm, cta_text: e.target.value })} placeholder="e.g. Shop Now" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link</label>
                  <input type="text" value={bannerForm.link} onChange={e => setBannerForm({ ...bannerForm, link: e.target.value })} placeholder="/?cat=member-offers" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gradient (bg)</label>
                  <input type="text" value={bannerForm.bg} onChange={e => setBannerForm({ ...bannerForm, bg: e.target.value })} placeholder="from-primary-600 to-primary-800" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Accent Gradient</label>
                  <input type="text" value={bannerForm.accent} onChange={e => setBannerForm({ ...bannerForm, accent: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emoji</label>
                  <input type="text" value={bannerForm.emoji} onChange={e => setBannerForm({ ...bannerForm, emoji: e.target.value })} placeholder="🛍️" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Decor Emojis (comma-separated)</label>
                  <input type="text" value={bannerForm.decor_emojis} onChange={e => setBannerForm({ ...bannerForm, decor_emojis: e.target.value })} placeholder="🎯,💎,✨" className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
                  <input type="number" value={bannerForm.sort_order} onChange={e => setBannerForm({ ...bannerForm, sort_order: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={bannerForm.is_active} onChange={e => setBannerForm({ ...bannerForm, is_active: e.target.checked })} className="w-4 h-4" />
                    Active
                  </label>
                </div>
                <div className="md:col-span-3 flex gap-2">
                  <button type="submit" disabled={createBanner.isPending || updateBanner.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 flex items-center gap-1 disabled:opacity-50">
                    <Save className="w-4 h-4" /> {editingBannerId ? 'Update' : 'Create'}
                  </button>
                  <button type="button" onClick={() => { setShowBannerForm(false); setEditingBannerId(null); resetBannerForm() }}
                    className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
                </div>
              </form>
            </Card>
          )}

          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Section</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Title</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Subtitle</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Order</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {banners?.map((b: any) => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3"><span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-medium">{sectionLabels[b.section] || b.section}</span></td>
                    <td className="px-4 py-3 font-medium">{b.emoji} {b.title}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{b.subtitle}</td>
                    <td className="px-4 py-3">{b.sort_order}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleBanner.mutate({ id: b.id, is_active: !b.is_active })}>
                        {b.is_active ? <ToggleRight className="w-5 h-5 text-green-500" /> : <ToggleLeft className="w-5 h-5 text-gray-300" />}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => handleEditBanner(b)} className="text-blue-600 hover:text-blue-800 text-xs font-medium">Edit</button>
                        <button onClick={() => { if (confirm(`Delete banner "${b.title}"?`)) deleteBanner.mutate(b.id) }} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!banners?.length && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No banners yet — add one to show on the storefront.</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {tab === 'flash' && (
        <>
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" /> Flash Sale
                </h3>
                {flashSale ? (
                  <p className="text-sm text-gray-500 mt-1">
                    Ends: {formatDate(flashSale.ends_at)} &middot; {flashSale.items.length} products &middot;{' '}
                    <span className={flashSale.is_active ? 'text-green-600 font-medium' : 'text-red-500 font-medium'}>
                      {flashSale.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-gray-500 mt-1">No flash sale configured yet.</p>
                )}
              </div>
              <div className="flex gap-2">
                {flashSale && (
                  <button onClick={() => deleteFlash.mutate(flashSale.id)}
                    className="px-3 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50">Delete</button>
                )}
                <button onClick={() => setShowFlashForm(!showFlashForm)}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700">
                  {flashSale ? 'Edit' : 'Create Flash Sale'}
                </button>
              </div>
            </div>

            {showFlashForm && (
              <form onSubmit={(e) => {
                e.preventDefault()
                if (!flashSale) createFlash.mutate(flashForm)
                else updateFlash.mutate({ id: flashSale.id, data: flashForm })
              }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ends At (date/time) *</label>
                  <input type="datetime-local" value={flashForm.ends_at} onChange={e => setFlashForm({ ...flashForm, ends_at: e.target.value })}
                    required className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={flashForm.is_active} onChange={e => setFlashForm({ ...flashForm, is_active: e.target.checked })} className="w-4 h-4" />
                    Active
                  </label>
                </div>
                <div className="flex items-end">
                  <button type="submit" disabled={createFlash.isPending}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">
                    {flashSale ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-800 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-gray-500" /> Flash Sale Products
                </h4>
                <button onClick={() => { setShowItemForm(!showItemForm); setEditingItemId(null); setItemForm({ product_id: '', flash_price: '', stock: 0, total_stock: 0 }) }}
                  disabled={!flashSale}
                  className="px-3 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50 flex items-center gap-1">
                  <Plus className="w-4 h-4" /> {showItemForm ? 'Cancel' : 'Add Product'}
                </button>
              </div>

              {!flashSale && <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">Create a flash sale first, then add discounted products.</p>}

              {showItemForm && flashSale && (
                <form onSubmit={handleItemSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 bg-orange-50 rounded-lg mb-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Product *</label>
                    <select value={itemForm.product_id} onChange={e => setItemForm({ ...itemForm, product_id: e.target.value })} required className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                      <option value="">Select product</option>
                      {products?.items?.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Flash Price</label>
                    <input type="number" step="0.01" min="0" value={itemForm.flash_price} onChange={e => setItemForm({ ...itemForm, flash_price: e.target.value })} placeholder="Optional" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Stock Left</label>
                    <input type="number" min="0" value={itemForm.stock} onChange={e => setItemForm({ ...itemForm, stock: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={addItem.isPending || updateItem.isPending}
                      className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">
                      {editingItemId ? 'Update' : 'Add'}
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-gray-600">Product</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-600">Regular</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-600">Flash Price</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-600">Stock</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {flashSale?.items?.map((it: any) => (
                      <tr key={it.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 font-medium">{it.product_name || it.product_id} <span className="text-gray-400 text-xs">{it.sku}</span></td>
                        <td className="px-4 py-2 text-gray-500">{it.selling_price ?? '—'}</td>
                        <td className="px-4 py-2 font-semibold text-orange-600">{it.flash_price ?? '—'}</td>
                        <td className="px-4 py-2">{it.stock} / {it.total_stock}</td>
                        <td className="px-4 py-2">
                          <div className="flex gap-2">
                            <button onClick={() => {
                              setEditingItemId(it.id)
                              setItemForm({ product_id: it.product_id, flash_price: it.flash_price ?? '', stock: it.stock, total_stock: it.total_stock })
                              setShowItemForm(true)
                            }} className="text-blue-600 hover:text-blue-800 text-xs font-medium">Edit</button>
                            <button onClick={() => { if (confirm('Remove this product?')) deleteItem.mutate(it.id) }} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!flashSale?.items?.length && (
                      <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No flash sale products yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
