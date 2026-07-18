'use client'

import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productsAPI } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Plus, Upload, Search, X, Edit3, Trash2, Image as ImageIcon } from 'lucide-react'

export default function CategoriesPage() {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imgInputRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [editingCategory, setEditingCategory] = useState<any>(null)
  const [uploadingImg, setUploadingImg] = useState(false)
  const [previewImg, setPreviewImg] = useState('')
  const [formData, setFormData] = useState({ name: '', description: '', sort_order: 0, icon: '', color: '', parent_id: '', meta_title: '', meta_description: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsAPI.categories.list().then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => productsAPI.categories.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setShowForm(false)
      setEditingCategory(null)
      setFormData({ name: '', description: '', sort_order: 0, icon: '', color: '', parent_id: '', meta_title: '', meta_description: '' })
      toast.success('Category created')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to create category'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => productsAPI.categories.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setShowForm(false)
      setEditingCategory(null)
      toast.success('Category updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to update category'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsAPI.categories.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['categories'] }); toast.success('Category deleted') },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed to delete'),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => productsAPI.categories.uploadCSV(file),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setShowUpload(false)
      const d = res.data
      toast.success(d.message || 'Upload successful')
      if (d.errors?.length > 0) toast.warning(`${d.total_errors} errors`)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Upload failed'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const startEdit = (cat: any) => {
    setEditingCategory(cat)
    setFormData({ name: cat.name, description: cat.description || '', sort_order: cat.sort_order, icon: cat.icon || '', color: cat.color || '', parent_id: cat.parent_id || '', meta_title: cat.meta_title || '', meta_description: cat.meta_description || '' })
    setPreviewImg(cat.image || '')
    setShowForm(true)
    setShowUpload(false)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const id = editingCategory?.id
    if (!file || !id) { toast.error('Save the category first, then upload image'); return }
    setUploadingImg(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const token = localStorage.getItem('access_token')
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/products/categories/${id}/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      })
      const data = await res.json()
      if (data.image_url) setPreviewImg(data.image_url)
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success('Image uploaded')
    } catch { toast.error('Upload failed') }
    setUploadingImg(false)
    if (imgInputRef.current) imgInputRef.current.value = ''
  }

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Delete category "${name}"?`)) deleteMutation.mutate(id)
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadMutation.mutate(file)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const filtered = data?.items?.filter((c: any) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  ) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
        <div className="flex gap-2">
          <button onClick={() => { setShowUpload(!showUpload); setShowForm(false) }}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
            <Upload className="w-4 h-4" /> Import CSV
          </button>
          <button onClick={() => { setShowForm(!showForm); setShowUpload(false); setEditingCategory(null); setFormData({ name: '', description: '', sort_order: 0, icon: '', color: '', parent_id: '', meta_title: '', meta_description: '' }); setPreviewImg('') }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      </div>

      {showUpload && (
        <Card className="p-6 border-green-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Import Categories via CSV</h3>
            <button onClick={() => setShowUpload(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition">
            <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFile} className="hidden" id="csv-file" />
            <label htmlFor="csv-file" className="cursor-pointer">
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Upload Categories CSV</p>
              <p className="text-xs text-gray-500 mt-1">Click to select file</p>
            </label>
          </div>
          {uploadMutation.isPending && <p className="mt-3 text-sm text-blue-600 font-medium">Uploading...</p>}
        </Card>
      )}

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Category Image</label>
              <div className="flex items-center gap-4">
                {previewImg && <img src={previewImg} alt="Preview" className="w-16 h-16 object-cover rounded-lg border" />}
                <input ref={imgInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="cat-img" />
                <label htmlFor="cat-img" className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm cursor-pointer hover:bg-gray-50">
                  <ImageIcon className="w-4 h-4" /> {editingCategory ? 'Upload Image' : 'Save first to upload image'}
                </label>
                {uploadingImg && <span className="text-sm text-blue-600">Uploading...</span>}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Parent Category</label>
              <select value={formData.parent_id} onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="">None (Top Level)</option>
                {data?.items?.filter((c: any) => c.id !== editingCategory?.id).map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
              <input type="number" value={formData.sort_order} onChange={(e) => setFormData({ ...formData, sort_order: +e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji or class)</label>
              <input type="text" value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. 🍚 or icon-name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <div className="flex gap-2">
                <input type="color" value={formData.color || '#3b82f6'} onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-10 h-10 rounded border cursor-pointer" />
                <input type="text" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="#3b82f6" />
              </div>
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" rows={2} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Meta Title (SEO)</label>
              <input type="text" value={formData.meta_title} onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Meta Description (SEO)</label>
              <input type="text" value={formData.meta_description} onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">{editingCategory ? 'Update' : 'Create'}</button>
              <button type="button" onClick={() => { setShowForm(false); setEditingCategory(null) }} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
            </div>
          </form>
        </Card>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories..." className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Image</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Slug</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Sort Order</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No categories found</td></tr>
              ) : (
                filtered.map((cat: any) => (
                  <tr key={cat.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      {cat.image ? (
                        <img src={cat.image} alt="" className="w-10 h-10 object-cover rounded" />
                      ) : (
                        <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center"><ImageIcon className="w-4 h-4 text-gray-400" /></div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">{cat.name}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{cat.slug}</td>
                    <td className="px-4 py-3 text-gray-500">{cat.description || '-'}</td>
                    <td className="px-4 py-3 text-center">{cat.sort_order}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cat.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {cat.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => startEdit(cat)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(cat.id, cat.name)} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete"><Trash2 className="w-4 h-4" /></button>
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
