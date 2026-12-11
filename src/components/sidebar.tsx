'use client';

import { Button } from '@/components/ui/button';
import { BarChart, Package, Users, ShoppingCart, History, Home, User, Banknote, ClipboardList, Settings, LogOut, BarChart3, LineChart, Sparkles } from 'lucide-react';
import { PepsiBottleLogo } from './pepsi-logo';
import { useUser } from '@/firebase';

interface SidebarProps {
  role: 'admin' | 'shop';
  activeSection: string;
  setActiveSection: (section: string) => void;
  orderBadgeCount?: number;
}

const navItems = {
  admin: [
    { id: 'dashboard', name: 'Dashboard', icon: BarChart },
    { id: 'products', name: 'Products', icon: Package },
    { id: 'orders', name: 'All Orders', icon: ShoppingCart },
    { id: 'delivered-orders', name: 'Delivered Orders', icon: ClipboardList },
    { id: 'shops', name: 'Shops', icon: Users },
    { id: 'shop-revenue', name: 'Shop Revenue', icon: Banknote },
    { id: 'shop-insights', name: 'Shop Insights', icon: LineChart },
    { id: 'visitor-analytics', name: 'Visitor Analytics', icon: BarChart3 },
    { id: 'settings', name: 'Settings', icon: Settings },
  ],
  shop: [
    { id: 'new_order', name: 'New Order', icon: Home },
    { id: 'order_history', name: 'My Orders', icon: History },
    { id: 'profile', name: 'Profile', icon: User },
  ],
};

export function Sidebar({ role, activeSection, setActiveSection, orderBadgeCount = 0 }: SidebarProps) {
  const items = navItems[role];
  const { signOut } = useUser();
  const isShop = role === 'shop';

  return (
    <aside
      className={
        isShop
          ? 'hidden w-64 flex-col bg-gradient-to-b from-[#051636] via-[#0a275c] to-[#0d357a] text-white p-4 shadow-2xl md:flex relative overflow-hidden border-r border-white/10'
          : 'hidden w-64 flex-col border-r bg-white p-4 shadow-xl md:flex'
      }
    >
      {isShop && (
        <>
          <div className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="pointer-events-none absolute bottom-10 -left-16 h-48 w-48 rounded-full bg-rose-500/15 blur-3xl" />
        </>
      )}

      <div
        className={
          isShop
            ? 'relative z-10 mb-7 flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md p-3.5 border border-white/15 shadow-lg group transition-all duration-300 hover:bg-white/15'
            : 'mb-8 flex items-center gap-4 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-200 p-4 shadow-md'
        }
      >
        <div
          className={
            isShop
              ? 'h-12 w-12 flex-shrink-0 rounded-full ring-2 ring-sky-300/60 p-0.5 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105'
              : 'h-14 w-14 flex-shrink-0'
          }
        >
          <PepsiBottleLogo />
        </div>
        <div className="flex flex-col min-w-0">
          <h1
            className={
              isShop
                ? 'text-lg font-extrabold text-white tracking-tight leading-tight'
                : 'text-xl font-bold text-gray-800 text-shadow-md leading-tight'
            }
          >
            Gajanan Enterprises
          </h1>
          {isShop && (
            <span className="text-xs font-semibold text-sky-300 tracking-wide mt-0.5 flex items-center gap-1">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Ghataprabha
            </span>
          )}
        </div>
      </div>

      <nav className="relative z-10 flex-1 space-y-2">
        {items.map((item) => {
          const isActive = activeSection === item.id;
          const showOrderBadge = isShop && item.id === 'order_history' && orderBadgeCount > 0;
          return (
            <Button
              key={item.id}
              variant="ghost"
              className={
                isShop
                  ? `w-full justify-between items-center text-sm h-12 px-4 rounded-xl transition-all duration-300 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-950/50 font-bold translate-x-1 border border-white/20'
                        : 'font-medium text-blue-100/80 hover:bg-white/10 hover:text-white hover:translate-x-1'
                    }`
                  : `w-full justify-start items-center gap-3 text-base h-12 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 hover:shadow-lg ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md font-bold'
                        : 'font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`
              }
              onClick={() => setActiveSection(item.id)}
            >
              <span className="flex items-center gap-3">
                <item.icon
                  className={`h-5 w-5 transition-transform duration-300 ${
                    isActive
                      ? 'text-white scale-110'
                      : isShop
                        ? 'text-sky-300/80'
                        : ''
                  }`}
                />
                <span>{item.name}</span>
              </span>
              {showOrderBadge && (
                <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white shadow-sm">
                  {orderBadgeCount}
                </span>
              )}
            </Button>
          );
        })}
      </nav>

      {isShop && (
        <div className="relative z-10 mb-4 rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-200 uppercase tracking-wider mb-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Direct Wholesale
          </div>
          <p className="text-xs text-blue-100/80 leading-relaxed">
            Free delivery &amp; instant Cash on Delivery checkout on all orders.
          </p>
        </div>
      )}

      <div className={isShop ? 'relative z-10 pt-4 border-t border-white/15 mt-auto' : 'pt-4 border-t mt-auto'}>
        <Button
          onClick={signOut}
          variant="outline"
          className={
            isShop
              ? 'w-full justify-start items-center gap-3 text-sm font-semibold h-11 px-4 rounded-xl bg-white/5 border-white/15 text-rose-200 hover:text-white hover:bg-rose-500/80 hover:border-rose-400 transition-all duration-300'
              : 'w-full justify-start items-center gap-3 text-base h-12 px-4 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50'
          }
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
}
