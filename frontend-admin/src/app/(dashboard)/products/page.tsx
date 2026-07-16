'use client'

import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Search, Plus, Upload, FileDown, X, Edit3, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'

export default function ProductsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [uploadType, setUploadType] = useState<'product' | 'category'>('product')
  const [editingProduct, setEditingProduct] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [formData, setFormData] = useState({
    name: '', sku: '', barcode: '', selling_price: 0, purchase_price: 0,
    member_price: 0, discount_percent: 0, product_type: 'grocery',
    description: '', min_stock_level: 0,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: () => productsAPI.list({ page, size: 20, search }).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => productsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowForm(false)
      setFormData({ name: '', sku: '', barcode: '', selling_price: 0, purchase_price: 0, member_price: 0, discount_percent: 0, product_type: 'grocery', description: '', min_stock_level: 0 })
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success('Product deleted')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to delete'),
  })

  const uploadMutation = useMutation({
    mutationFn: ({ type, file }: { type: 'product' | 'category'; file: File }) =>
      type === 'category' ? productsAPI.categories.uploadCSV(file) : productsAPI.uploadCSV(file),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowUpload(false)
      const data = res.data
      toast.success(data.message || 'Upload successful')
      if (data.errors?.length > 0) {
        toast.warning(`${data.total_errors} errors found`)
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Upload failed'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const startEdit = (product: any) => {
    setEditingProduct(product)
    setFormData({
      name: product.name, sku: product.sku, barcode: product.barcode || '',
      selling_price: product.selling_price, purchase_price: product.purchase_price || 0,
      member_price: product.member_price || 0, discount_percent: product.discount_percent || 0,
      product_type: product.product_type || 'grocery',
      description: product.description || '', min_stock_level: product.min_stock_level || 0,
    })
    setShowForm(true)
    setShowUpload(false)
  }

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Delete product "${name}"?`)) deleteMutation.mutate(id)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadMutation.mutate({ type: uploadType, file })
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowUpload(!showUpload); setShowForm(false) }}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
          >
            <Upload className="w-4 h-4" /> Import CSV
          </button>
          <button
            onClick={() => { setShowForm(!showForm); setShowUpload(false) }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {showUpload && (
        <Card className="p-6 border-green-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">CSV Import</h3>
            <button onClick={() => setShowUpload(false)} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => setUploadType('product')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                uploadType === 'product' ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Import Products
            </button>
            <button
              onClick={() => setUploadType('category')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                uploadType === 'category' ? 'bg-blue-100 text-blue-800 border border-blue-300' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Import Categories
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
              id="csv-file-input"
            />
            <label htmlFor="csv-file-input" className="cursor-pointer">
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">
                {uploadType === 'category' ? 'Upload Categories CSV' : 'Upload Products CSV'}
              </p>
              <p className="text-xs text-gray-500 mt-1">Click to select a CSV file</p>
            </label>
          </div>
          {uploadMutation.isPending && (
            <div className="mt-3 text-sm text-blue-600 font-medium">Uploading...</div>
          )}
          <div className="mt-3 text-xs text-gray-500">
            <details>
              <summary className="cursor-pointer font-medium text-gray-700">CSV Format</summary>
              {uploadType === 'category' ? (
                <pre className="mt-2 bg-gray-50 p-3 rounded text-xs overflow-x-auto">
name,description,sort_order{'\n'}
Vegetables,Fresh vegetables,1{'\n'}
Fruits,Fresh fruits,2
                </pre>
              ) : (
                <pre className="mt-2 bg-gray-50 p-3 rounded text-xs overflow-x-auto">
sku,name,barcode,category_name,brand_name,unit_name,purchase_price,selling_price,member_price,wholesale_price,discount_percent,tax_percent,product_type,min_stock_level,max_stock_level,description,has_expiry,weight,weight_unit{'\n'}
PRD001,Apple,8901234567890,Fruits,Brand A,Kg,50.00,80.00,75.00,78.00,0,5,grocery,10,100,Fresh apples,false,1,kg
                </pre>
              )}
            </details>
          </div>
        </Card>
      )}

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
              <input type="text" value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Barcode</label>
              <input type="text" value={formData.barcode} onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price (৳)</label>
              <input type="number" step="0.01" value={formData.selling_price} onChange={(e) => setFormData({ ...formData, selling_price: +e.target.value })}
                className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price (৳)</label>
              <input type="number" step="0.01" value={formData.purchase_price} onChange={(e) => setFormData({ ...formData, purchase_price: +e.target.value })}
                className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Member Price (৳)</label>
              <input type="number" step="0.01" value={formData.member_price} onChange={(e) => setFormData({ ...formData, member_price: +e.target.value })}
                className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select value={formData.product_type} onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                className="input-field">
                <option value="grocery">Grocery</option>
                <option value="vegetable">Vegetable</option>
                <option value="fish">Fish</option>
                <option value="meat">Meat</option>
                <option value="household">Household</option>
                <option value="electronics">Electronics</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Discount %</label>
              <input type="number" value={formData.discount_percent} onChange={(e) => setFormData({ ...formData, discount_percent: +e.target.value })}
                className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Stock Level</label>
              <input type="number" value={formData.min_stock_level} onChange={(e) => setFormData({ ...formData, min_stock_level: +e.target.value })}
                className="input-field" />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field" rows={2} />
            </div>
            <div className="md:col-span-3 flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                {editingProduct ? 'Update Product' : 'Create Product'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingProduct(null) }} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </form>
        </Card>
      )}

            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search products..."
                className="input-field pl-10"
              />
            </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Selling Price</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Member Price</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Discount</th>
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
                    <td className="px-4 py-3 font-mono text-xs">{product.sku}</td>
                    <td className="px-4 py-3 font-medium">
                      <div>{product.name}</div>
                      {product.barcode && <div className="text-xs text-gray-400">Barcode: {product.barcode}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize">{product.product_type}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(product.selling_price)}</td>
                    <td className="px-4 py-3 text-right">{product.member_price ? formatCurrency(product.member_price) : '-'}</td>
                    <td className="px-4 py-3 text-right">{product.discount_percent}%</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        product.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {product.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => startEdit(product)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(product.id, product.name)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
