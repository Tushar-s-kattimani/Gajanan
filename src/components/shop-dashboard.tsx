'use client';

import { useState, useMemo } from 'react';
import { useUser, useCollection } from '@/firebase';
import { Sidebar } from '@/components/sidebar';
import { Header } from '@/components/header';
import { NewOrder } from '@/components/new-order';
import { OrderHistory } from '@/components/order-history';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { ShopProfile } from '@/components/shop-profile';
import { MobileSidebar } from './mobile-sidebar';

export function ShopDashboard() {
  const [activeSection, setActiveSection] = useState('new_order');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useUser();

  const userOrdersQuery = useMemo(() => {
    if (!user) return null;
    return query(collection(db, 'orders'), where('shopId', '==', user.uid));
  }, [user?.uid]);

  const productsQuery = useMemo(() => query(collection(db, 'products'), orderBy('position')), []);

  const { data: orders, loading: ordersLoading } = useCollection(userOrdersQuery);
  const { data: products, loading: productsLoading } = useCollection(productsQuery);

  const pendingOrdersCount = useMemo(
    () => orders.filter((o: any) => o.status === 'Pending' || o.status === 'Confirmed').length,
    [orders]
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'new_order':
        return (
          <NewOrder
            products={products}
            loading={productsLoading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onNavigate={setActiveSection}
          />
        );
      case 'order_history':
        return (
          <OrderHistory
            orders={orders}
            loading={ordersLoading}
            onStartNewOrder={() => setActiveSection('new_order')}
          />
        );
      case 'profile':
        return <ShopProfile />;
      default:
        return (
          <NewOrder
            products={products}
            loading={productsLoading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onNavigate={setActiveSection}
          />
        );
    }
  };

  return (
    <div className="relative flex h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/40 overflow-hidden">
      {/* Subtle ambient background glows */}
      <div className="pointer-events-none fixed top-0 right-0 h-[420px] w-[420px] rounded-full bg-blue-400/10 blur-3xl -translate-y-1/3 translate-x-1/4" />
      <div className="pointer-events-none fixed bottom-0 left-1/4 h-[360px] w-[360px] rounded-full bg-rose-400/5 blur-3xl translate-y-1/3" />

      <Sidebar
        role="shop"
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        orderBadgeCount={pendingOrdersCount}
      />
      <MobileSidebar
        role="shop"
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        isOpen={mobileMenuOpen}
        setIsOpen={setMobileMenuOpen}
        orderBadgeCount={pendingOrdersCount}
      />
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
        <Header
          onMenuClick={() => setMobileMenuOpen(true)}
          searchQuery={activeSection === 'new_order' ? searchQuery : undefined}
          setSearchQuery={activeSection === 'new_order' ? setSearchQuery : undefined}
          onNavigate={setActiveSection}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 lg:p-10 scroll-smooth">
          <div key={activeSection} className="animate-in fade-in slide-in-from-bottom-3 duration-300">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
