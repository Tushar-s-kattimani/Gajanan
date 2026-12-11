'use client';

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { BarChart, Package, Users, ShoppingCart, History, Home, User, Banknote, ClipboardList, Settings, LogOut, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PepsiBottleLogo } from './pepsi-logo';
import { useUser } from '@/firebase';

interface MobileSidebarProps {
  role: 'admin' | 'shop';
  activeSection: string;
  setActiveSection: (section: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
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
    { id: 'visitor-analytics', name: 'Visitor Analytics', icon: BarChart3 },
    { id: 'settings', name: 'Settings', icon: Settings },
  ],
  shop: [
    { id: 'new_order', name: 'New Order', icon: Home },
    { id: 'order_history', name: 'My Orders', icon: History },
    { id: 'profile', name: 'Profile', icon: User },
  ],
};

export function MobileSidebar({
  role,
  activeSection,
  setActiveSection,
  isOpen,
  setIsOpen,
  orderBadgeCount = 0,
}: MobileSidebarProps) {
  const items = navItems[role];
  const { signOut } = useUser();
  const isShop = role === 'shop';

  const handleSectionClick = (sectionId: string) => {
    setActiveSection(sectionId);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent
        side="left"
        className={
          isShop
            ? 'p-0 w-72 bg-gradient-to-b from-[#051636] via-[#0a275c] to-[#0d357a] text-white border-r border-white/10'
            : 'p-0 w-64 bg-white'
        }
      >
        <div className="flex h-full flex-col">
          <SheetHeader className="p-4">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <div
              className={
                isShop
                  ? 'flex items-center gap-3.5 rounded-2xl bg-white/10 backdrop-blur-md p-3.5 border border-white/15 shadow-lg'
                  : 'flex items-center gap-4 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-200 p-4 shadow-md'
              }
            >
              <div className={isShop ? 'h-12 w-12 flex-shrink-0 rounded-full ring-2 ring-sky-300/60 p-0.5' : 'h-14 w-14 flex-shrink-0'}>
                <PepsiBottleLogo />
              </div>
              <div className="flex flex-col text-left">
                <h1 className={isShop ? 'text-lg font-extrabold text-white leading-tight' : 'text-xl font-bold text-gray-800 text-shadow-md leading-tight'}>
                  Gajanan Enterprises
                </h1>
                {isShop && (
                  <span className="text-xs font-semibold text-sky-300 mt-0.5">
                    Ghataprabha
                  </span>
                )}
              </div>
            </div>
          </SheetHeader>
          <nav className="flex-1 space-y-2 p-4">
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
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg font-bold border border-white/20'
                            : 'font-medium text-blue-100/85 hover:bg-white/10 hover:text-white'
                        }`
                      : `w-full justify-start items-center gap-3 text-base h-12 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 hover:shadow-lg ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md font-bold'
                            : 'font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`
                  }
                  onClick={() => handleSectionClick(item.id)}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className={cn('h-5 w-5 transition-colors', isActive ? 'text-white' : isShop ? 'text-sky-300/80' : '')} />
                    <span>{item.name}</span>
                  </span>
                  {showOrderBadge && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                      {orderBadgeCount}
                    </span>
                  )}
                </Button>
              );
            })}
          </nav>
          <div className={isShop ? 'p-4 border-t border-white/15 mt-auto' : 'p-4 border-t mt-auto'}>
            <Button
              onClick={() => {
                setIsOpen(false);
                signOut();
              }}
              variant="outline"
              className={
                isShop
                  ? 'w-full justify-start items-center gap-3 text-sm font-semibold h-11 px-4 rounded-xl bg-white/5 border-white/15 text-rose-200 hover:text-white hover:bg-rose-500/80'
                  : 'w-full justify-start items-center gap-3 text-base h-12 px-4 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50'
              }
            >
              <LogOut className="h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
