'use client'

import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import ProductUOMManager from '@/components/products/ProductUOMManager'
import BulkPriceUpdater from '@/components/products/BulkPriceUpdater'
import VariantMatrixEditor from '@/components/products/VariantMatrixEditor'
import BOMManager from '@/components/products/BOMManager'
import { Search, Plus, Upload, X, Edit3, Trash2, Image as ImageIcon, Package, DollarSign, Layers, Boxes, Eye, EyeOff } from 'lucide-react'

const defaultForm = {
  name: '', sku: '', barcode: '', selling_price: 0, purchase_price: 0,
  member_price: 0, wholesale_price: 0, discount_percent: 0, tax_percent: 0,
  product_type: 'grocery', description: '', min_stock_level: 0, max_stock_level: 0,
  category_id: '', brand_id: '', unit_id: '', has_expiry: false,
  is_active: true,
  weight: 0, weight_unit: '',
  reorder_point: 0, reorder_quantity: 0,
  is_digital: false, has_serial: false, has_batch: false,
  length: 0, width: 0, height: 0, dimension_unit: '',
  hs_code: '', origin_country: '',
  shelf_life_days: 0, storage_instructions: '', nutritional_info: '', ingredients: '',
  barcode_type: '', moq: 0,
  meta_title: '', meta_description: '', tags: '',
}

export default function ProductsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [uploadType, setUploadType] = useState<'product' | 'category'>('product')
  const [editingProduct, setEditingProduct] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImg, setUploadingImg] = useState(false)
  const [formData, setFormData] = useState({ ...defaultForm })
  const [previewImg, setPreviewImg] = useState('')
  const [showBrandForm, setShowBrandForm] = useState(false)
  const [newBrandName, setNewBrandName] = useState('')
  const [newBrandDesc, setNewBrandDesc] = useState('')
  const [showUnitForm, setShowUnitForm] = useState(false)
  const [newUnitName, setNewUnitName] = useState('')
  const [newUnitShort, setNewUnitShort] = useState('')
  const [uomProduct, setUomProduct] = useState<any>(null)
  const [showBulkPrice, setShowBulkPrice] = useState(false)
  const [variantProduct, setVariantProduct] = useState<any>(null)
  const [bomProduct, setBomProduct] = useState<any>(null)

  const resetForm = () => { setFormData({ ...defaultForm }); setPreviewImg('') }

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsAPI.categories.list().then(r => r.data),
  })
  const { data: brandData } = useQuery({
    queryKey: ['brands'],
    queryFn: () => productsAPI.brands.list().then(r => r.data),
  })
  const { data: unitData } = useQuery({
    queryKey: ['units'],
    queryFn: () => productsAPI.units.list().then(r => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: () => productsAPI.list({ page, size: 20, search }).then((r) => r.data),
  })

  const createBrandMutation = useMutation({
    mutationFn: (data: any) => productsAPI.brands.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['brands'] })
      setFormData({ ...formData, brand_id: res.data?.id || res.id || '' })
      setShowBrandForm(false)
      setNewBrandName('')
      setNewBrandDesc('')
      toast.success('Brand created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create brand'),
  })

  const createUnitMutation = useMutation({
    mutationFn: (data: any) => productsAPI.units.create(data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['units'] })
      setFormData({ ...formData, unit_id: res.data?.id || res.id || '' })
      setShowUnitForm(false)
      setNewUnitName('')
      setNewUnitShort('')
      toast.success('Unit created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create unit'),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => productsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowForm(false)
      resetForm()
      toast.success('Product created successfully')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create product'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => productsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setEditingProduct(null)
      setShowForm(false)
      toast.success('Product updated successfully')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to update product'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['products'] }); toast.success('Product deleted') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to delete'),
  })

  const uploadMutation = useMutation({
    mutationFn: ({ type, file }: { type: 'product' | 'category'; file: File }) =>
      type === 'category' ? productsAPI.categories.uploadCSV(file) : productsAPI.uploadCSV(file),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowUpload(false)
      const d = res.data
      toast.success(d.message || 'Upload successful')
      if (d.errors?.length > 0) toast.warning(`${d.total_errors} errors`)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Upload failed'),
  })

  const imageUploadMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      const form = new FormData()
      form.append('file', file)
      return fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/products/${id}/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
        body: form,
      }).then(r => r.json())
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setUploadingImg(false)
      if (data.image_url) setPreviewImg(data.image_url)
      toast.success('Image uploaded')
    },
    onError: () => { setUploadingImg(false); toast.error('Image upload failed') },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload: any = { ...formData }
    if (!payload.sku) {
      payload.sku = `SKU-${Date.now()}`
    }
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data: payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const startEdit = (product: any) => {
    setEditingProduct(product)
    setFormData({
      name: product.name, sku: product.sku, barcode: product.barcode || '',
      selling_price: product.selling_price, purchase_price: product.purchase_price || 0,
      member_price: product.member_price || 0, wholesale_price: product.wholesale_price || 0,
      discount_percent: product.discount_percent || 0, tax_percent: product.tax_percent || 0,
      product_type: product.product_type || 'grocery',
      description: product.description || '', min_stock_level: product.min_stock_level || 0,
      max_stock_level: product.max_stock_level || 0,
      category_id: product.category_id || '', brand_id: product.brand_id || '',
      unit_id: product.unit_id || '', has_expiry: product.has_expiry || false,
      is_active: product.is_active !== false,
      weight: product.weight || 0, weight_unit: product.weight_unit || '',
      reorder_point: product.reorder_point || 0, reorder_quantity: product.reorder_quantity || 0,
      is_digital: product.is_digital || false, has_serial: product.has_serial || false, has_batch: product.has_batch || false,
      length: product.length || 0, width: product.width || 0, height: product.height || 0,
      dimension_unit: product.dimension_unit || '',
      hs_code: product.hs_code || '', origin_country: product.origin_country || '',
      shelf_life_days: product.shelf_life_days || 0, storage_instructions: product.storage_instructions || '',
      nutritional_info: product.nutritional_info || '', ingredients: product.ingredients || '',
      barcode_type: product.barcode_type || '', moq: product.moq || 0,
      meta_title: product.meta_title || '', meta_description: product.meta_description || '', tags: product.tags || '',
    })
    setPreviewImg(product.image || '')
    setShowForm(true)
    setShowUpload(false)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editingProduct?.id && !data?.items?.[0]?.id) {
      if (!editingProduct) { toast.error('Create the product first, then upload image'); return }
    }
    const id = editingProduct?.id
    if (id && file) {
      setUploadingImg(true)
      imageUploadMutation.mutate({ id, file })
    }
    if (imgInputRef.current) imgInputRef.current.value = ''
  }

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Delete product "${name}"?`)) deleteMutation.mutate(id)
  }

  const toggleActive = (product: any) => {
    updateMutation.mutate({ id: product.id, data: { is_active: !product.is_active } })
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadMutation.mutate({ type: uploadType, file })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const brands: any[] = Array.isArray(brandData) ? brandData : (brandData?.items || [])
  const units: any[] = Array.isArray(unitData) ? unitData : (unitData?.items || [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <div className="flex gap-2">
          <button onClick={() => { setShowUpload(!showUpload); setShowForm(false) }}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm">
            <Upload className="w-4 h-4" /> Import CSV
          </button>
          <button onClick={() => setShowBulkPrice(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm">
            <DollarSign className="w-4 h-4" /> Bulk Price
          </button>
          <button onClick={() => { setShowForm(!showForm); setShowUpload(false); resetForm(); setEditingProduct(null) }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {showUpload && (
        <Card className="p-6 border-green-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">CSV Import</h3>
            <button onClick={() => setShowUpload(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="flex gap-4 mb-4">
            <button onClick={() => setUploadType('product')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${uploadType === 'product' ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Import Products</button>
            <button onClick={() => setUploadType('category')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${uploadType === 'category' ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Import Categories</button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition">
            <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileUpload} className="hidden" id="csv-file-input" />
            <label htmlFor="csv-file-input" className="cursor-pointer">
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">{uploadType === 'category' ? 'Upload Categories CSV' : 'Upload Products CSV'}</p>
              <p className="text-xs text-gray-500 mt-1">Click to select a CSV file</p>
            </label>
          </div>
          {uploadMutation.isPending && <div className="mt-3 text-sm text-blue-600 font-medium">Uploading...</div>}
        </Card>
      )}

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Product Image</label>
              <div className="flex items-center gap-4">
                {previewImg && (
                  <img src={previewImg} alt="Preview" className="w-16 h-16 object-cover rounded-lg border" />
                )}
                <input ref={imgInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="product-img" />
                <label htmlFor="product-img" className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm cursor-pointer hover:bg-gray-50">
                  <ImageIcon className="w-4 h-4" /> {editingProduct ? 'Upload Image' : 'Save product first to upload image'}
                </label>
                {uploadingImg && <span className="text-sm text-blue-600">Uploading...</span>}
              </div>
            </div>
            <div className="md:col-span-4 flex items-center gap-3 bg-gray-50 border rounded-lg p-3">
              <input type="checkbox" id="is_active" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="rounded w-4 h-4" />
              <label htmlFor="is_active" className="text-sm font-medium text-gray-800 cursor-pointer">Active — show in storefront</label>
              <span className={`ml-auto inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${formData.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {formData.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
              <input type="text" value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} className="input-field" placeholder="Auto-generated if empty" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barcode</label>
              <input type="text" value={formData.barcode} onChange={(e) => setFormData({ ...formData, barcode: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={formData.category_id} onChange={(e) => setFormData({ ...formData, category_id: e.target.value })} className="input-field">
                <option value="">Select category</option>
                {catData?.items?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
              <div className="flex gap-1">
                <select value={formData.brand_id} onChange={(e) => setFormData({ ...formData, brand_id: e.target.value })} className="input-field flex-1">
                  <option value="">Select brand</option>
                  {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button type="button" onClick={() => setShowBrandForm(!showBrandForm)}
                  className="px-2 py-1 bg-gray-100 border rounded text-gray-600 hover:bg-gray-200 text-xs whitespace-nowrap"
                  title="Add new brand">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {showBrandForm && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg border space-y-2">
                  <input type="text" value={newBrandName} onChange={(e) => setNewBrandName(e.target.value)}
                    className="input-field text-sm" placeholder="Brand name" required />
                  <input type="text" value={newBrandDesc} onChange={(e) => setNewBrandDesc(e.target.value)}
                    className="input-field text-sm" placeholder="Description (optional)" />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => {
                      if (newBrandName.trim()) createBrandMutation.mutate({ name: newBrandName.trim(), description: newBrandDesc.trim() || undefined })
                    }} className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                      disabled={createBrandMutation.isPending}>
                      {createBrandMutation.isPending ? 'Saving...' : 'Save Brand'}
                    </button>
                    <button type="button" onClick={() => { setShowBrandForm(false); setNewBrandName(''); setNewBrandDesc('') }}
                      className="px-3 py-1 border rounded text-xs hover:bg-gray-50">Cancel</button>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <div className="flex gap-1">
                <select value={formData.unit_id} onChange={(e) => setFormData({ ...formData, unit_id: e.target.value })} className="input-field flex-1">
                  <option value="">Select unit</option>
                  {units.map((u: any) => <option key={u.id} value={u.id}>{u.name} ({u.short_name})</option>)}
                </select>
                <button type="button" onClick={() => setShowUnitForm(!showUnitForm)}
                  className="px-2 py-1 bg-gray-100 border rounded text-gray-600 hover:bg-gray-200 text-xs whitespace-nowrap"
                  title="Add new unit">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {showUnitForm && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg border space-y-2">
                  <input type="text" value={newUnitName} onChange={(e) => setNewUnitName(e.target.value)}
                    className="input-field text-sm" placeholder="Unit name (e.g. Kilogram)" required />
                  <input type="text" value={newUnitShort} onChange={(e) => setNewUnitShort(e.target.value)}
                    className="input-field text-sm" placeholder="Short name (e.g. kg)" required />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => {
                      if (newUnitName.trim() && newUnitShort.trim()) createUnitMutation.mutate({ name: newUnitName.trim(), short_name: newUnitShort.trim() })
                    }} className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                      disabled={createUnitMutation.isPending}>
                      {createUnitMutation.isPending ? 'Saving...' : 'Save Unit'}
                    </button>
                    <button type="button" onClick={() => { setShowUnitForm(false); setNewUnitName(''); setNewUnitShort('') }}
                      className="px-3 py-1 border rounded text-xs hover:bg-gray-50">Cancel</button>
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select value={formData.product_type} onChange={(e) => setFormData({ ...formData, product_type: e.target.value })} className="input-field">
                <option value="grocery">Grocery</option>
                <option value="vegetable">Vegetable</option>
                <option value="fish">Fish</option>
                <option value="meat">Meat</option>
                <option value="household">Household</option>
                <option value="electronics">Electronics</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price (৳)</label>
              <input type="number" step="0.01" value={formData.selling_price} onChange={(e) => setFormData({ ...formData, selling_price: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price (৳)</label>
              <input type="number" step="0.01" value={formData.purchase_price} onChange={(e) => setFormData({ ...formData, purchase_price: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Member Price (৳)</label>
              <input type="number" step="0.01" value={formData.member_price} onChange={(e) => setFormData({ ...formData, member_price: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Wholesale Price (৳)</label>
              <input type="number" step="0.01" value={formData.wholesale_price} onChange={(e) => setFormData({ ...formData, wholesale_price: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Discount %</label>
              <input type="number" value={formData.discount_percent} onChange={(e) => setFormData({ ...formData, discount_percent: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax %</label>
              <input type="number" value={formData.tax_percent} onChange={(e) => setFormData({ ...formData, tax_percent: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock Level</label>
              <input type="number" value={formData.min_stock_level} onChange={(e) => setFormData({ ...formData, min_stock_level: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Stock Level</label>
              <input type="number" value={formData.max_stock_level} onChange={(e) => setFormData({ ...formData, max_stock_level: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight</label>
              <div className="flex gap-2">
                <input type="number" step="0.01" value={formData.weight || ''} onChange={(e) => setFormData({ ...formData, weight: +e.target.value })} className="input-field" placeholder="0" />
                <select value={formData.weight_unit} onChange={(e) => setFormData({ ...formData, weight_unit: e.target.value })} className="input-field w-24">
                  <option value="">Unit</option><option value="kg">Kg</option><option value="g">g</option><option value="l">L</option><option value="ml">mL</option><option value="pcs">Pcs</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" id="has_expiry" checked={formData.has_expiry} onChange={(e) => setFormData({ ...formData, has_expiry: e.target.checked })} className="rounded" />
              <label htmlFor="has_expiry" className="text-sm text-gray-700">Has Expiry Date</label>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Point</label>
              <input type="number" value={formData.reorder_point} onChange={(e) => setFormData({ ...formData, reorder_point: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Qty</label>
              <input type="number" value={formData.reorder_quantity} onChange={(e) => setFormData({ ...formData, reorder_quantity: +e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MOQ</label>
              <input type="number" value={formData.moq} onChange={(e) => setFormData({ ...formData, moq: +e.target.value })} className="input-field" placeholder="Min order qty" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">HS Code</label>
              <input type="text" value={formData.hs_code} onChange={(e) => setFormData({ ...formData, hs_code: e.target.value })} className="input-field" placeholder="Harmonized code" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origin Country</label>
              <input type="text" value={formData.origin_country} onChange={(e) => setFormData({ ...formData, origin_country: e.target.value })} className="input-field" placeholder="e.g. Bangladesh" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barcode Type</label>
              <select value={formData.barcode_type} onChange={(e) => setFormData({ ...formData, barcode_type: e.target.value })} className="input-field">
                <option value="">Default</option>
                <option value="EAN13">EAN-13</option>
                <option value="UPCA">UPC-A</option>
                <option value="CODE128">CODE-128</option>
                <option value="QR">QR Code</option>
              </select>
            </div>
            <div className="flex items-center gap-4 pt-6">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formData.is_digital} onChange={(e) => setFormData({ ...formData, is_digital: e.target.checked })} className="rounded" />
                <span className="text-sm text-gray-700">Digital</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formData.has_serial} onChange={(e) => setFormData({ ...formData, has_serial: e.target.checked })} className="rounded" />
                <span className="text-sm text-gray-700">Serial #</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formData.has_batch} onChange={(e) => setFormData({ ...formData, has_batch: e.target.checked })} className="rounded" />
                <span className="text-sm text-gray-700">Batch</span>
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dimensions (L×W×H)</label>
              <div className="flex gap-1">
                <input type="number" step="0.1" value={formData.length || ''} onChange={(e) => setFormData({ ...formData, length: +e.target.value })} className="input-field" placeholder="L" />
                <input type="number" step="0.1" value={formData.width || ''} onChange={(e) => setFormData({ ...formData, width: +e.target.value })} className="input-field" placeholder="W" />
                <input type="number" step="0.1" value={formData.height || ''} onChange={(e) => setFormData({ ...formData, height: +e.target.value })} className="input-field" placeholder="H" />
                <select value={formData.dimension_unit} onChange={(e) => setFormData({ ...formData, dimension_unit: e.target.value })} className="input-field w-20">
                  <option value="">Unit</option><option value="cm">cm</option><option value="in">in</option><option value="mm">mm</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shelf Life (Days)</label>
              <input type="number" value={formData.shelf_life_days || ''} onChange={(e) => setFormData({ ...formData, shelf_life_days: +e.target.value })} className="input-field" placeholder="0 = no limit" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Storage Instructions</label>
              <input type="text" value={formData.storage_instructions} onChange={(e) => setFormData({ ...formData, storage_instructions: e.target.value })} className="input-field" placeholder="e.g. Keep refrigerated" />
            </div>
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nutritional Info</label>
              <input type="text" value={formData.nutritional_info} onChange={(e) => setFormData({ ...formData, nutritional_info: e.target.value })} className="input-field" placeholder="e.g. Calories: 100, Protein: 5g" />
            </div>
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Ingredients</label>
              <input type="text" value={formData.ingredients} onChange={(e) => setFormData({ ...formData, ingredients: e.target.value })} className="input-field" placeholder="e.g. Wheat flour, sugar, salt" />
            </div>
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
              <input type="text" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} className="input-field" placeholder="Comma-separated tags" />
            </div>
            <div className="md:col-span-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input-field" rows={2} />
            </div>
            <div className="md:col-span-4 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meta Title (SEO)</label>
                <input type="text" value={formData.meta_title} onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })} className="input-field" placeholder="Page title" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Meta Description (SEO)</label>
                <input type="text" value={formData.meta_description} onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })} className="input-field" placeholder="Page description" />
              </div>
            </div>
            <div className="md:col-span-4 flex gap-2">
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
                {createMutation.isPending || updateMutation.isPending ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingProduct(null); resetForm(); setShowBrandForm(false); setShowUnitForm(false) }}
                className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search products..." className="input-field pl-10" />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Image</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Category</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Price</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Member</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : data?.items?.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">No products found</td></tr>
              ) : (
                data?.items?.map((product: any) => (
                  <tr key={product.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      {product.image ? (
                        <img src={product.image} alt="" className="w-10 h-10 object-cover rounded" />
                      ) : (
                        <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center"><ImageIcon className="w-4 h-4 text-gray-400" /></div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{product.sku}</td>
                    <td className="px-4 py-3 font-medium">
                      <div>{product.name}</div>
                      {product.barcode && <div className="text-xs text-gray-400">{product.barcode}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs">{product.category?.name || '-'}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(product.selling_price)}</td>
                    <td className="px-4 py-3 text-right">{product.member_price ? formatCurrency(product.member_price) : '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${product.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {product.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => toggleActive(product)} className={`p-1.5 rounded hover:bg-gray-100 ${product.is_active ? 'text-gray-500 hover:text-green-600' : 'text-gray-400 hover:text-green-600'}`} title={product.is_active ? 'Hide from storefront' : 'Show in storefront'}>
                          {product.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                        <button onClick={() => startEdit(product)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => setBomProduct(product)} className="p-1.5 text-orange-600 hover:bg-orange-50 rounded" title="BOM/Kits"><Boxes className="w-4 h-4" /></button>
                        <button onClick={() => setVariantProduct(product)} className="p-1.5 text-purple-600 hover:bg-purple-50 rounded" title="Variants"><Layers className="w-4 h-4" /></button>
                        <button onClick={() => setUomProduct(product)} className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="UOM"><Package className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(product.id, product.name)} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {bomProduct && (
        <BOMManager
          productId={bomProduct.id}
          productName={bomProduct.name}
          onClose={() => setBomProduct(null)}
        />
      )}
      {variantProduct && (
        <VariantMatrixEditor
          productId={variantProduct.id}
          productName={variantProduct.name}
          onClose={() => setVariantProduct(null)}
        />
      )}
      {uomProduct && (
        <ProductUOMManager
          productId={uomProduct.id}
          productName={uomProduct.name}
          onClose={() => setUomProduct(null)}
        />
      )}
      {showBulkPrice && (
        <BulkPriceUpdater onClose={() => setShowBulkPrice(false)} />
      )}
    </div>
  )
}
