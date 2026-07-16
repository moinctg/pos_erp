'use client'

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ediAPI } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/Card'
import { toast } from 'sonner'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'

export default function EDIPage() {
  const [file, setFile] = useState<File | null>(null)

  const { data: documents } = useQuery({
    queryKey: ['edi-documents'],
    queryFn: () => ediAPI.list().then(r => r.data),
  })

  const parseMutation = useMutation({
    mutationFn: (f: File) => ediAPI.parse(f),
    onSuccess: (res) => {
      toast.success('EDI document parsed successfully')
      setFile(null)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Parse failed'),
  })

  const handleUpload = () => {
    if (file) parseMutation.mutate(file)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">EDI Document Processing</h1>

      <Card className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-blue-600" />
          Upload EDI Document
        </h3>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">X12 Document (850, 810, 856)</label>
            <input type="file" accept=".edi,.txt,.x12" onChange={e => setFile(e.target.files?.[0] || null)}
              className="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <button onClick={handleUpload} disabled={!file || parseMutation.isPending}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50">
            {parseMutation.isPending ? 'Parsing...' : 'Parse'}
          </button>
        </div>
        {file && <p className="text-xs text-gray-500 mt-2">Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)</p>}
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Document Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Summary</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody>
              {documents?.map((d: any) => (
                <tr key={d.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{d.document_type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      d.status === 'parsed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {d.status === 'parsed' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{d.summary?.type || '-'}</td>
                  <td className="px-4 py-3 text-xs">{formatDate(d.created_at)}</td>
                </tr>
              ))}
              {(!documents || documents.length === 0) && (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">No EDI documents processed</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
