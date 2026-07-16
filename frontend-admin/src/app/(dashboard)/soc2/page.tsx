'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { soc2API } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { Shield, CheckCircle, AlertTriangle, Clock, FileText } from 'lucide-react'

export default function SOC2Page() {
  const { data, isLoading } = useQuery({
    queryKey: ['soc2-checklist'],
    queryFn: () => soc2API.checklist().then(r => r.data),
  })

  const allControls = data?.categories?.flatMap((c: any) => c.controls) || []
  const implemented = allControls.filter((c: any) => c.status === 'implemented').length
  const documented = allControls.filter((c: any) => c.status === 'documented').length
  const pending = allControls.filter((c: any) => c.status === 'pending').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">SOC 2 Compliance</h1>
        <span className="text-xs text-gray-400">{data?.framework}</span>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5 text-center">
          <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-green-600">{implemented}</p>
          <p className="text-xs text-gray-500">Implemented</p>
        </Card>
        <Card className="p-5 text-center">
          <FileText className="w-8 h-8 text-blue-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-blue-600">{documented}</p>
          <p className="text-xs text-gray-500">Documented</p>
        </Card>
        <Card className="p-5 text-center">
          <AlertTriangle className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-yellow-600">{pending}</p>
          <p className="text-xs text-gray-500">Pending</p>
        </Card>
      </div>

      <div className="space-y-4">
        {data?.categories?.map((cat: any) => (
          <Card key={cat.category} className="p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              {cat.category}
            </h3>
            <div className="space-y-2">
              {cat.controls?.map((ctrl: any) => (
                <div key={ctrl.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="mt-0.5">
                    {ctrl.status === 'implemented' ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : ctrl.status === 'documented' ? (
                      <FileText className="w-4 h-4 text-blue-500" />
                    ) : (
                      <Clock className="w-4 h-4 text-yellow-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400">{ctrl.id}</span>
                      <span className="text-sm font-medium">{ctrl.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        ctrl.status === 'implemented' ? 'bg-green-100 text-green-700' :
                        ctrl.status === 'documented' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>{ctrl.status}</span>
                    </div>
                    {ctrl.evidence && <p className="text-xs text-gray-500 mt-1">{ctrl.evidence}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
