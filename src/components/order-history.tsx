'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  CreditCard,
  PackageCheck,
  Clock,
  CheckCircle2,
  Truck,
  ShoppingBag,
  Receipt,
  ArrowRight,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const statusStyles: { [key: string]: { badge: string; dot: string } } = {
  Pending: {
    badge: 'bg-amber-50 text-amber-700 border border-amber-200',
    dot: 'bg-amber-500 animate-pulse',
  },
  Confirmed: {
    badge: 'bg-blue-50 text-blue-700 border border-blue-200',
    dot: 'bg-blue-500 animate-pulse',
  },
  Delivered: {
    badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    dot: 'bg-emerald-500',
  },
};

const paymentStatusColors: { [key: string]: string } = {
  Pending: 'text-amber-600 bg-amber-50 border-amber-200',
  Paid: 'text-emerald-600 bg-emerald-50 border-emerald-200',
};

const PROGRESS_STEPS = [
  { key: 'Pending', label: 'Order Placed', icon: Clock },
  { key: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'Delivered', label: 'Delivered', icon: Truck },
];

function getStepIndex(status: string) {
  if (status === 'Delivered') return 2;
  if (status === 'Confirmed') return 1;
  return 0;
}

export function OrderHistory({
  orders = [],
  loading,
  onStartNewOrder,
}: {
  orders: any[];
  loading: boolean;
  onStartNewOrder?: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Confirmed' | 'Delivered'>('All');

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      if (a.createdAt && b.createdAt) {
        return b.createdAt.toMillis() - a.createdAt.toMillis();
      }
      return 0;
    });
  }, [orders]);

  const stats = useMemo(() => {
    let totalSpent = 0;
    let pendingCount = 0;
    let confirmedCount = 0;
    let deliveredCount = 0;

    for (const o of sortedOrders) {
      const amt = (o.items || []).reduce(
        (acc: number, item: any) => acc + item.quantity * (item.rate || 0),
        0
      );
      totalSpent += amt;
      if (o.status === 'Pending') pendingCount += 1;
      else if (o.status === 'Confirmed') confirmedCount += 1;
      else if (o.status === 'Delivered') deliveredCount += 1;
    }

    return {
      total: sortedOrders.length,
      active: pendingCount + confirmedCount,
      pendingCount,
      confirmedCount,
      deliveredCount,
      totalSpent,
    };
  }, [sortedOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return sortedOrders;
    return sortedOrders.filter((o) => o.status === statusFilter);
  }, [sortedOrders, statusFilter]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="animate-card-enter border-slate-200/80 bg-white/95 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Orders</p>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{stats.total}</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          style={{ animationDelay: '60ms' }}
          className="animate-card-enter border-slate-200/80 bg-white/95 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
        >
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">In Progress</p>
              <p className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">{stats.active}</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          style={{ animationDelay: '120ms' }}
          className="animate-card-enter border-slate-200/80 bg-white/95 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
        >
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Delivered</p>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">{stats.deliveredCount}</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PackageCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          style={{ animationDelay: '180ms' }}
          className="animate-card-enter border-slate-200/80 bg-white/95 rounded-2xl shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5"
        >
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Value</p>
              <p className="text-xl sm:text-2xl font-black text-[#004B93] mt-1 truncate">
                ₹{stats.totalSpent.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Receipt className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Order List Card */}
      <Card className="border-slate-200/90 bg-white/95 backdrop-blur-md rounded-2xl shadow-sm overflow-hidden animate-card-enter">
        <CardHeader className="border-b border-slate-100 bg-white px-5 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-xl font-extrabold text-slate-900">Your Order History</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {(['All', 'Pending', 'Confirmed', 'Delivered'] as const).map((tab) => {
                const count =
                  tab === 'All'
                    ? stats.total
                    : tab === 'Pending'
                      ? stats.pendingCount
                      : tab === 'Confirmed'
                        ? stats.confirmedCount
                        : stats.deliveredCount;
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                      active
                        ? 'bg-[#004B93] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm text-slate-500">Loading your orders...</p>
            </div>
          ) : filteredOrders.length > 0 ? (
            <Accordion type="single" collapsible className="w-full space-y-3.5">
              {filteredOrders.map((order, idx) => {
                const totalAmount = (order.items || []).reduce(
                  (acc: number, item: any) => acc + item.quantity * (item.rate || 0),
                  0
                );
                const totalUnits = (order.items || []).reduce(
                  (acc: number, item: any) => acc + (item.quantity || 0),
                  0
                );
                const style = statusStyles[order.status] || statusStyles.Pending;
                const currentStep = getStepIndex(order.status);

                return (
                  <AccordionItem
                    value={order.id}
                    key={order.id}
                    style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                    className="animate-card-enter border border-slate-200/90 rounded-2xl bg-white shadow-sm hover:shadow-md transition-all overflow-hidden"
                  >
                    <AccordionTrigger className="p-4 sm:px-5 hover:no-underline hover:bg-slate-50/70 transition-colors">
                      <div className="flex w-full items-center justify-between pr-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 text-sm text-left w-full items-center">
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Order ID</div>
                            <div className="font-mono text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                              #{order.id.substring(0, 8).toUpperCase()}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Date</div>
                            <div className="font-medium text-slate-700 mt-0.5">
                              {order.createdAt ? new Date(order.createdAt.toMillis()).toLocaleDateString() : 'N/A'}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Amount ({totalUnits} units)
                            </div>
                            <div className="font-extrabold text-[#004B93] mt-0.5">
                              {totalAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                            </div>
                          </div>
                          <div className="text-left">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                              Status
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full ${style.badge}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                              {order.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 space-y-5">
                      {/* Visual 3-Step Order Progress Tracker */}
                      <div className="rounded-xl bg-white border border-slate-200/80 p-4">
                        <div className="flex items-center justify-between relative">
                          <div className="absolute left-6 right-6 top-4 h-1 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500 rounded-full"
                              style={{ width: `${(currentStep / 2) * 100}%` }}
                            />
                          </div>
                          {PROGRESS_STEPS.map((step, stepIdx) => {
                            const Icon = step.icon;
                            const done = stepIdx <= currentStep;
                            const isCurrent = stepIdx === currentStep;
                            return (
                              <div key={step.key} className="relative z-10 flex flex-col items-center gap-1.5">
                                <div
                                  className={`h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all ${
                                    done
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/25'
                                      : 'bg-white border-slate-200 text-slate-400'
                                  } ${isCurrent && order.status !== 'Delivered' ? 'ring-4 ring-blue-100' : ''}`}
                                >
                                  <Icon className="h-4 w-4" />
                                </div>
                                <span
                                  className={`text-[11px] font-bold ${
                                    done ? 'text-slate-800' : 'text-slate-400'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm bg-white px-4 py-2.5 rounded-xl border border-slate-200/80">
                        <div className="flex items-center gap-2 text-slate-700">
                          <CreditCard className="h-4 w-4 text-blue-600" />
                          <span className="font-semibold">Payment Method:</span>
                          <span>{order.paymentMethod}</span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            paymentStatusColors[order.paymentStatus] || paymentStatusColors.Pending
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </div>

                      <div className="rounded-xl bg-white border border-slate-200/80 overflow-hidden">
                        <Table>
                          <TableHeader className="bg-slate-50">
                            <TableRow>
                              <TableHead className="font-bold text-slate-700">Product</TableHead>
                              <TableHead className="font-bold text-slate-700">Size</TableHead>
                              <TableHead className="text-center font-bold text-slate-700">Quantity</TableHead>
                              <TableHead className="text-right font-bold text-slate-700">Rate</TableHead>
                              <TableHead className="text-right font-bold text-slate-700">Amount</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(order.items || []).map((item: any, index: number) => (
                              <TableRow key={`${item.id}-${index}`} className="hover:bg-blue-50/30">
                                <TableCell className="font-medium text-slate-800">{item.name}</TableCell>
                                <TableCell className="text-slate-600">{item.size}</TableCell>
                                <TableCell className="text-center font-semibold">{item.quantity}</TableCell>
                                <TableCell className="text-right text-slate-600">
                                  {item.rate?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) ?? 'N/A'}
                                </TableCell>
                                <TableCell className="text-right font-bold text-slate-900">
                                  {(item.quantity * (item.rate || 0)).toLocaleString('en-IN', {
                                    style: 'currency',
                                    currency: 'INR',
                                  })}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          ) : (
            <div className="flex flex-col items-center justify-center py-14 text-center space-y-3">
              <div className="h-16 w-16 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center animate-item-float">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="text-lg font-bold text-slate-900">
                {statusFilter === 'All' ? 'You have no orders yet' : `No ${statusFilter.toLowerCase()} orders`}
              </p>
              <p className="text-sm text-slate-500 max-w-xs">
                {statusFilter === 'All'
                  ? 'Start adding Pepsi products to your cart to place your first wholesale order.'
                  : 'Try switching the status filter above to see your other orders.'}
              </p>
              {statusFilter === 'All' && onStartNewOrder && (
                <Button
                  onClick={onStartNewOrder}
                  className="mt-2 rounded-full bg-[#004B93] hover:bg-blue-700 text-white font-bold px-5"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
