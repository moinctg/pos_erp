'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { permissionsAPI } from '@/lib/api'
import { Card } from '@/components/ui/Card'
import { Shield, Save, RotateCcw, Search, Check, X, ChevronDown, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'

const ROLES = ['admin', 'manager', 'inventory', 'accountant', 'cashier', 'delivery', 'member']

const ROLE_COLORS: Record<string, string> = {
  admin: 'text-red-600 bg-red-100',
  manager: 'text-purple-600 bg-purple-100',
  inventory: 'text-yellow-600 bg-yellow-100',
  accountant: 'text-green-600 bg-green-100',
  cashier: 'text-blue-600 bg-blue-100',
  delivery: 'text-orange-600 bg-orange-100',
  member: 'text-gray-600 bg-gray-100',
}

export default function PermissionsPage() {
  const queryClient = useQueryClient()
  const [selectedRole, setSelectedRole] = useState('cashier')
  const [permissions, setPermissions] = useState<Record<string, string[]>>({})
  const [expandedModule, setExpandedModule] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [isDirty, setIsDirty] = useState(false)

  const { data: modulesData } = useQuery({
    queryKey: ['permissions-modules'],
    queryFn: () => permissionsAPI.listModules().then(r => r.data),
  })

  const { data: roleData, isLoading } = useQuery({
    queryKey: ['permissions-role', selectedRole],
    queryFn: () => permissionsAPI.getRole(selectedRole).then(r => r.data),
  })

  useEffect(() => {
    if (roleData?.permissions) {
      setPermissions(JSON.parse(JSON.stringify(roleData.permissions)))
      setIsDirty(false)
    }
  }, [roleData])

  const updateMutation = useMutation({
    mutationFn: () => permissionsAPI.updateRole(selectedRole, permissions),
    onSuccess: () => {
      toast.success(`Permissions updated for ${selectedRole}`)
      queryClient.invalidateQueries({ queryKey: ['permissions-role', selectedRole] })
      setIsDirty(false)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const resetMutation = useMutation({
    mutationFn: () => permissionsAPI.resetRole(selectedRole),
    onSuccess: () => {
      toast.success(`Permissions reset for ${selectedRole}`)
      queryClient.invalidateQueries({ queryKey: ['permissions-role', selectedRole] })
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const toggleModuleAction = (module: string, action: string) => {
    setPermissions(prev => {
      const current = [...(prev[module] || [])]
      const idx = current.indexOf(action)
      if (idx >= 0) current.splice(idx, 1)
      else current.push(action)
      const allActions = modulesData?.find((m: any) => m.module === module)?.actions || []
      if (current.length === allActions.length) return { ...prev, [module]: ['*'] }
      return { ...prev, [module]: current }
    })
    setIsDirty(true)
  }

  const toggleModuleAll = (module: string) => {
    setPermissions(prev => {
      const current = prev[module] || []
      const allActions = modulesData?.find((m: any) => m.module === module)?.actions || []
      if (current.length === allActions.length || current.includes('*')) {
        return { ...prev, [module]: [] }
      }
      return { ...prev, [module]: ['*'] }
    })
    setIsDirty(true)
  }

  const modules = modulesData || []
  const filteredModules = modules.filter((m: any) =>
    m.module.toLowerCase().includes(search.toLowerCase())
  )

  const hasAllActions = (module: string) => {
    const actions = permissions[module] || []
    const allActions = modules.find((m: any) => m.module === module)?.actions || []
    return actions.includes('*') || actions.length === allActions.length
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6 text-blue-600" /> Role & Permission Management
        </h1>
        <div className="flex gap-2">
          {isDirty && (
            <button onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
              <Save className="w-4 h-4" /> {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          )}
          <button onClick={() => resetMutation.mutate()}
            disabled={resetMutation.isPending}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-100 text-red-600 rounded-lg text-sm hover:bg-red-200 disabled:opacity-50">
            <RotateCcw className="w-4 h-4" /> Reset to Default
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Role Selection */}
        <Card className="p-4 lg:col-span-1">
          <h3 className="font-semibold text-sm mb-3">Roles</h3>
          <div className="space-y-1">
            {ROLES.map(role => (
              <button key={role} onClick={() => setSelectedRole(role)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition flex items-center justify-between ${
                  selectedRole === role ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'hover:bg-gray-100 text-gray-700'
                }`}>
                <span className="capitalize">{role}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[role] || ''}`}>{role}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* Permissions Grid */}
        <Card className="p-4 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              <span className="capitalize">{selectedRole}</span> Permissions
            </h3>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search modules..." className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-200" />
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : (
            <div className="space-y-2">
              {filteredModules.map((mod: any) => (
                <div key={mod.module} className="border rounded-xl overflow-hidden">
                  <button onClick={() => setExpandedModule(expandedModule === mod.module ? null : mod.module)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition">
                    <div className="flex items-center gap-3">
                      {expandedModule === mod.module ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                      <span className="font-medium text-sm capitalize">{mod.module}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        hasAllActions(mod.module) ? 'bg-green-100 text-green-700' :
                        (permissions[mod.module]?.length || 0) > 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {hasAllActions(mod.module) ? 'All' : `${permissions[mod.module]?.length || 0}/${mod.actions.length}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
                        <input type="checkbox" checked={hasAllActions(mod.module)}
                          onChange={() => toggleModuleAll(mod.module)}
                          className="accent-blue-600" />
                        Select All
                      </label>
                    </div>
                  </button>
                  {expandedModule === mod.module && (
                    <div className="px-4 pb-3 pt-1 border-t bg-gray-50">
                      <div className="flex flex-wrap gap-2">
                        {mod.actions.map((action: string) => {
                          const active = permissions[mod.module]?.includes('*') || permissions[mod.module]?.includes(action)
                          return (
                            <button key={action} onClick={() => toggleModuleAction(mod.module, action)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition border ${
                                active
                                  ? 'bg-green-50 text-green-700 border-green-200'
                                  : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-100'
                              }`}>
                              {active ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                              {action}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {filteredModules.length === 0 && (
                <div className="text-center py-12 text-gray-400">No modules found</div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
