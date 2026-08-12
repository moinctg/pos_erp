'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, ShoppingBag, Package, Truck,
  ClipboardList, BarChart3, Settings, LogOut, CreditCard,
  Store, FileText,   ShoppingCart, Navigation, MessageCircle,
  Tags, Shield, Wrench, Percent, Repeat, Wallet, Megaphone,
  DollarSign, Building2, BarChart4, Upload, Map, Briefcase, Sparkles,
  DatabaseBackup,
} from 'lucide-react'

interface MenuItem {
  href: string
  label: string
  icon: any
  roles?: string[]
}

const allMenuItems: MenuItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/pos', label: 'POS', icon: CreditCard, roles: ['admin', 'manager', 'cashier'] },
  { href: '/products', label: 'Products', icon: Package, roles: ['admin', 'manager', 'inventory'] },
  { href: '/categories', label: 'Categories', icon: Tags, roles: ['admin', 'manager', 'inventory'] },
  { href: '/inventory', label: 'Inventory', icon: Store, roles: ['admin', 'manager', 'inventory'] },
  { href: '/vendors', label: 'Vendors', icon: Truck, roles: ['admin', 'manager', 'inventory'] },
  { href: '/purchases', label: 'Purchases', icon: ShoppingCart, roles: ['admin', 'manager', 'inventory'] },
  { href: '/orders', label: 'Orders', icon: ClipboardList, roles: ['admin', 'manager', 'cashier', 'delivery'] },
  { href: '/delivery', label: 'Delivery', icon: Navigation, roles: ['admin', 'manager', 'delivery'] },
  { href: '/members', label: 'Members', icon: Users, roles: ['admin', 'manager'] },
  { href: '/members/dues', label: 'Member Dues', icon: Wallet, roles: ['admin', 'manager'] },
  { href: '/members/apply', label: 'New Application', icon: FileText, roles: ['admin', 'manager'] },
  { href: '/hr', label: 'HR', icon: Briefcase, roles: ['admin', 'manager'] },
  { href: '/accounting', label: 'Accounting', icon: BarChart3, roles: ['admin', 'manager', 'accountant'] },
  { href: '/reports', label: 'Reports', icon: FileText, roles: ['admin', 'manager', 'accountant'] },
  { href: '/users', label: 'Users', icon: Shield, roles: ['admin', 'manager'] },
  { href: '/settings/permissions', label: 'Permissions', icon: Shield, roles: ['admin'] },
  { href: '/crm', label: 'CRM', icon: MessageCircle, roles: ['admin', 'manager'] },
  { href: '/marketing', label: 'Marketing', icon: Megaphone, roles: ['admin', 'manager'] },
  { href: '/coupons', label: 'Coupons', icon: Percent, roles: ['admin', 'manager'] },
  { href: '/promotions', label: 'Promotions', icon: Sparkles, roles: ['admin', 'manager'] },
  { href: '/storefront', label: 'Storefront', icon: ShoppingBag, roles: ['admin', 'manager'] },
  { href: '/subscriptions', label: 'Subscriptions', icon: Repeat, roles: ['admin', 'manager'] },
  { href: '/budgets', label: 'Budgets', icon: Wallet, roles: ['admin', 'manager', 'accountant'] },
  { href: '/currency', label: 'Currency', icon: DollarSign, roles: ['admin', 'manager', 'accountant'] },
  { href: '/companies', label: 'Companies', icon: Building2, roles: ['admin'] },
  { href: '/insights', label: 'Insights', icon: BarChart4, roles: ['admin', 'manager'] },
  { href: '/edi', label: 'EDI', icon: Upload, roles: ['admin', 'manager'] },
  { href: '/tracking', label: 'Tracking', icon: Map, roles: ['admin', 'manager', 'delivery'] },
  { href: '/backups', label: 'Data Backup', icon: DatabaseBackup, roles: ['admin', 'manager'] },
  { href: '/soc2', label: 'SOC 2', icon: Shield, roles: ['admin'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'manager'] },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [userRole, setUserRole] = useState<string | null>(null)

  useEffect(() => {
    setUserRole(localStorage.getItem('user_role'))
  }, [])

  const menuItems = allMenuItems.filter((item) => {
    if (!item.roles) return true
    if (!userRole) return false
    if (userRole === 'admin') return true
    return item.roles.includes(userRole)
  })

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user_role')
    localStorage.removeItem('user_id')
    router.push('/auth/login')
  }

  return (
    <aside className="w-64 bg-gray-900 text-white h-screen sticky top-0 flex flex-col">
      <div className="p-6 border-b border-gray-700 flex items-center gap-3">
        <div className="w-10 h-10 relative shrink-0">
          <Image src="/logo.png" alt="Logo" width={40} height={40} className="rounded-lg object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold leading-tight">POS ERP</h2>
          <p className="text-xs text-gray-400">Management System</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white w-full transition"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </aside>
  )
}
