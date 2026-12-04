'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { doc, updateDoc, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, User, Download, Calendar, Clock, Info, Filter, Phone, CreditCard, Trash2, MessageSquare, Smartphone, Send, Copy, X } from 'lucide-react';
import { useMemo, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const statusColors: { [key: string]: string } = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Confirmed: 'bg-blue-100 text-blue-800',
  Delivered: 'bg-green-100 text-green-800',
};

const paymentStatusColors: { [key: string]: string } = {
  Pending: 'text-yellow-600',
  Paid: 'text-green-600',
};

export function AllOrders({ orders: initialOrders = [], users = [], loading }: { orders: any[], users: any[], loading: boolean }) {
  const { toast } = useToast();
  const [orders, setOrders] = useState(initialOrders);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending'>('Pending');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const [smsDialogOpen, setSmsDialogOpen] = useState(false);
  const [smsPhone, setSmsPhone] = useState('');
  const [smsSelectedDate, setSmsSelectedDate] = useState<string>('');
  const [smsType, setSmsType] = useState<'delivery' | 'holiday' | null>(null);

  const [orderShareDialogOpen, setOrderShareDialogOpen] = useState(false);
  const [orderShareChannel, setOrderShareChannel] = useState<'sms' | 'whatsapp'>('whatsapp');
  const [orderRecipientPhone, setOrderRecipientPhone] = useState('');
  const [orderShareText, setOrderShareText] = useState('');

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem('pepsi_order_recipient_phone');
      if (savedPhone) setOrderRecipientPhone(savedPhone);
    } catch {
      // ignore storage access errors
    }
  }, []);

  const locations = useMemo(() => {
    const locSet = new Set<string>();
    const adminUser = users.find(u => u.role === 'admin');
    if (adminUser && adminUser.locations && Array.isArray(adminUser.locations)) {
      adminUser.locations.forEach((loc: string) => loc && locSet.add(loc.trim()));
    }
    users.forEach(u => {
      if (u.role === 'shop' && u.location) {
        locSet.add(u.location.trim());
      }
    });
    return Array.from(locSet).filter(Boolean).sort();
  }, [users]);

  useEffect(() => {
    setOrders(initialOrders.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis()));
  }, [initialOrders]);


  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const orderRef = doc(db, 'orders', orderId);
    try {
      await updateDoc(orderRef, { status: newStatus });
      setOrders(prevOrders => prevOrders.map(o => o.id === orderId ? {...o, status: newStatus} : o));
      toast({ title: 'Success', description: 'Order status updated.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to update status: ${error.message}` });
    }
  };

  const handleBulkStatusChangeForDate = async (dateStr: string, newStatus: string) => {
    const ordersForDate = filteredOrdersList.filter(order => {
      if (!order.createdAt?.toDate) return false;
      return order.createdAt.toDate().toLocaleDateString('en-CA') === dateStr;
    });
    
    if (ordersForDate.length === 0) return;
    if (!window.confirm(`Are you sure you want to mark all ${ordersForDate.length} orders for this date as ${newStatus}?`)) return;

    try {
      const batch = writeBatch(db);
      ordersForDate.forEach(order => {
        batch.update(doc(db, 'orders', order.id), { status: newStatus });
      });
      await batch.commit();

      setOrders(prevOrders => prevOrders.map(o => {
        if (!o.createdAt?.toDate) return o;
        const oDateStr = o.createdAt.toDate().toLocaleDateString('en-CA');
        return oDateStr === dateStr ? { ...o, status: newStatus } : o;
      }));

      toast({ title: 'Success', description: `Updated ${ordersForDate.length} orders to ${newStatus}.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to bulk update status: ${error.message}` });
    }
  };

  const handleDeleteSingleOrder = async (orderId: string) => {
    const password = window.prompt('Please enter the admin password to delete this order:');
    if (password !== '151571') {
      if (password !== null) toast({ variant: 'destructive', title: 'Incorrect password', description: 'You cannot delete this order.' });
      return;
    }
    if (!window.confirm('Are you sure you want to delete this order? This cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setOrders(prev => prev.filter(o => o.id !== orderId));
      toast({ title: 'Success', description: 'Order deleted successfully.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to delete order: ${error.message}` });
    }
  };

  const handleDeleteShopOrders = async (shopId: string, dateStr: string, ordersCount: number) => {
    const password = window.prompt(`Please enter the admin password to delete all ${ordersCount} orders for this shop:`);
    if (password !== '151571') {
       if (password !== null) toast({ variant: 'destructive', title: 'Incorrect password', description: 'You cannot delete these orders.' });
       return;
    }
    if (!window.confirm(`Are you sure you want to delete all ${ordersCount} orders? This cannot be undone.`)) return;
    
    const ordersToDelete = filteredOrdersList.filter(order => {
      if (order.shopId !== shopId) return false;
      if (!order.createdAt?.toDate) return false;
      return order.createdAt.toDate().toLocaleDateString('en-CA') === dateStr;
    });

    try {
      const batch = writeBatch(db);
      ordersToDelete.forEach(order => {
        batch.delete(doc(db, 'orders', order.id));
      });
      await batch.commit();

      const idsToDelete = new Set(ordersToDelete.map(o => o.id));
      setOrders(prev => prev.filter(o => !idsToDelete.has(o.id)));
      toast({ title: 'Success', description: `Deleted ${ordersToDelete.length} orders successfully.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to delete orders: ${error.message}` });
    }
  };

  const handleDeleteDateOrders = async (dateStr: string, ordersCount: number) => {
    const password = window.prompt(`Please enter the admin password to delete all ${ordersCount} orders for this date:`);
    if (password !== '151571') {
       if (password !== null) toast({ variant: 'destructive', title: 'Incorrect password', description: 'You cannot delete these orders.' });
       return;
    }
    if (!window.confirm(`Are you sure you want to delete all ${ordersCount} orders for this date? This cannot be undone.`)) return;
    
    const ordersToDelete = filteredOrdersList.filter(order => {
      if (!order.createdAt?.toDate) return false;
      return order.createdAt.toDate().toLocaleDateString('en-CA') === dateStr;
    });

    try {
      const batch = writeBatch(db);
      ordersToDelete.forEach(order => {
        batch.delete(doc(db, 'orders', order.id));
      });
      await batch.commit();

      const idsToDelete = new Set(ordersToDelete.map(o => o.id));
      setOrders(prev => prev.filter(o => !idsToDelete.has(o.id)));
      toast({ title: 'Success', description: `Deleted ${ordersToDelete.length} orders successfully.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to delete orders: ${error.message}` });
    }
  };

  const handleSendSMS = (phone: string, type: string, orderDateStr: string) => {
    setSmsPhone(phone);
    setSmsSelectedDate('');
    setSmsType(type as 'delivery' | 'holiday');
    setSmsDialogOpen(true);
  };

  const confirmSendSMS = () => {
     if (!smsSelectedDate || !smsType) return;
     const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
     const selectedDateObj = new Date(smsSelectedDate + 'T00:00:00');
     const selectedDayName = days[selectedDateObj.getDay()];
     const formattedDate = selectedDateObj.toLocaleDateString('en-GB'); // dd/mm/yyyy
     
     let message = '';
     if (smsType === 'holiday') {
        const nextDateObj = new Date(selectedDateObj);
        nextDateObj.setDate(nextDateObj.getDate() + 1);
        const nextDayName = days[nextDateObj.getDay()];
        
        message = `📢 Order Update – Gajanan Enterprises\n\nToday, ${selectedDayName}, is a holiday.\nYour order will be processed and delivered tomorrow (${nextDayName}) by 1:00 PM. 🥤🚚\n\nThank you for your understanding and support. 🙏\n\nGajanan Enterprises – Ghataprabha`;
     } else {
        message = `📢 Order Update – Gajanan Enterprises\n\nYour order will be delivered on ${formattedDate} (${selectedDayName}). 🥤🚚\n\nThank you for your understanding and support. 🙏\n\nGajanan Enterprises – Ghataprabha`;
     }
     
     window.open(`sms:${smsPhone}?body=${encodeURIComponent(message)}`, '_blank');
     setSmsDialogOpen(false);
  };

  const handleBulkSendSMS = (dateStr: string, type: string) => {
    const ordersForDate = filteredOrdersList.filter(order => {
      if (!order.createdAt?.toDate) return false;
      return order.createdAt.toDate().toLocaleDateString('en-CA') === dateStr;
    });

    const phonesSet = new Set<string>();
    ordersForDate.forEach(order => {
        const shopInfo = usersMap.get(order.shopId);
        if (shopInfo && shopInfo.phoneNumber) {
            phonesSet.add(shopInfo.phoneNumber);
        }
    });

    const phonesArray = Array.from(phonesSet);
    if (phonesArray.length === 0) {
        toast({ title: 'No Phone Numbers', description: 'No phone numbers found for shops with orders on this date.' });
        return;
    }

    const phonesJoined = phonesArray.join(',');
    handleSendSMS(phonesJoined, type, dateStr);
  };

  const usersMap = useMemo(() => {
    const map = new Map();
    users.forEach(user => map.set(user.id, user));
    return map;
  }, [users]);
  
  const ordersCountByLocation = useMemo(() => {
    let list = statusFilter === 'all' 
      ? orders.filter(order => order.status !== 'Delivered')
      : orders.filter(order => order.status === 'Pending');

    if (dateFilter) {
      const selectedDay = new Date(dateFilter + 'T00:00:00');
      const startOfDay = selectedDay.getTime();
      const endOfDay = new Date(selectedDay).setHours(23, 59, 59, 999);
      
      list = list.filter(order => {
        if (!order.createdAt?.toMillis) return false;
        const ms = order.createdAt.toMillis();
        return ms >= startOfDay && ms <= endOfDay;
      });
    }

    const counts: Record<string, number> = {};
    let totalCount = 0;
    
    list.forEach(order => {
        const shopInfo = usersMap.get(order.shopId);
        if (shopInfo && shopInfo.location) {
            const loc = shopInfo.location;
            counts[loc] = (counts[loc] || 0) + 1;
        }
        totalCount++;
    });

    return { counts, totalCount };
  }, [orders, usersMap, statusFilter, dateFilter]);

  const filteredOrdersList = useMemo(() => {
    let list = statusFilter === 'all' 
      ? orders.filter(order => order.status !== 'Delivered')
      : orders.filter(order => order.status === 'Pending');

    if (locationFilter !== 'all') {
      list = list.filter(order => {
        const shopInfo = usersMap.get(order.shopId);
        return shopInfo && shopInfo.location === locationFilter;
      });
    }

    if (dateFilter) {
      const selectedDay = new Date(dateFilter + 'T00:00:00');
      const startOfDay = selectedDay.getTime();
      const endOfDay = new Date(selectedDay).setHours(23, 59, 59, 999);
      
      list = list.filter(order => {
        if (!order.createdAt?.toMillis) return false;
        const ms = order.createdAt.toMillis();
        return ms >= startOfDay && ms <= endOfDay;
      });
    }

    return list;
  }, [orders, usersMap, statusFilter, locationFilter, dateFilter]);

  const ordersByDate = useMemo(() => {
    const groupedByDate: { [key: string]: any[] } = {};
    filteredOrdersList.forEach(order => {
        if (!order.createdAt?.toDate) return;
        const dateStr = order.createdAt.toDate().toLocaleDateString('en-CA'); // YYYY-MM-DD
        if (!groupedByDate[dateStr]) {
            groupedByDate[dateStr] = [];
        }
        groupedByDate[dateStr].push(order);
    });

    const processedData = Object.entries(groupedByDate).map(([date, dateOrders]) => {
      const hasPendingOrdersOnDate = dateOrders.some(order => order.status === 'Pending');

      const ordersByShop = dateOrders.reduce((acc, order) => {
        const shopInfo = usersMap.get(order.shopId);
        if (!shopInfo) {
          return acc;
        }
        if (!acc[order.shopId]) {
          acc[order.shopId] = {
            shopInfo: shopInfo,
            orders: [],
          };
        }
        acc[order.shopId].orders.push(order);
        return acc;
      }, {} as any);

      return {
        date,
        totalOrders: dateOrders.length,
        hasPending: hasPendingOrdersOnDate,
        shops: Object.values(ordersByShop).map((shopData: any) => ({
            ...shopData,
            orders: shopData.orders.sort((a: any, b: any) => b.createdAt?.toMillis() - a.createdAt?.toMillis()),
        })),
      };
    });

    return processedData.sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredOrdersList, usersMap]);


  
  const handleDownloadPdf = () => {
    const doc = new jsPDF('landscape');
    
    const title = `Customer Orders Report${locationFilter !== 'all' ? ` - ${locationFilter}` : ''}${statusFilter !== 'all' ? ` (${statusFilter})` : ''}`;
      
    doc.text(title, 14, 15);

    const groupedOrders: { 
      [key: string]: { 
        date: string; 
        shopName: string; 
        phoneNumber: string;
        items: { [key: string]: { name: string; size: string; quantity: number, amount: number } } 
      } 
    } = {};

    filteredOrdersList.forEach(order => {
      const shopInfo = usersMap.get(order.shopId);
      const shopName = shopInfo ? shopInfo.shopName : 'N/A';
      const phoneNumber = shopInfo?.phoneNumber || '';
      const orderDate = order.createdAt?.toDate().toLocaleDateString('en-GB') || 'N/A';
      
      const key = `${orderDate}_${order.shopId}`;
      
      if (!groupedOrders[key]) {
        groupedOrders[key] = {
          date: orderDate,
          shopName,
          phoneNumber,
          items: {}
        };
      }
      
      const group = groupedOrders[key];
      order.items.forEach((item: any) => {
        const itemKey = `${item.name}_${item.size}`;
        if (!group.items[itemKey]) {
          group.items[itemKey] = {
            name: item.name,
            size: item.size,
            quantity: 0,
            amount: 0
          };
        }
        group.items[itemKey].quantity += item.quantity;
        group.items[itemKey].amount += (item.quantity * (item.rate || 0));
      });
    });

    const tableBody = Object.values(groupedOrders).map(group => {
      const itemsArray = Object.values(group.items);
      const orderNames = itemsArray.map(item => item.name).join('\n');
      const orderSizes = itemsArray.map(item => item.size).join('\n');
      const quantities = itemsArray.map(item => item.quantity).join('\n');
      const amounts = itemsArray.map(item => `Rs. ${item.amount.toLocaleString('en-IN')}`).join('\n');
      
      return [
        group.date,
        group.shopName,
        group.phoneNumber,
        orderNames,
        orderSizes,
        quantities,
        amounts
      ];
    });

    (doc as any).autoTable({
      startY: 20,
      head: [['Date', 'Shop Name', 'Phone', 'Order', 'Size', 'Quantity', 'Amount']],
      body: tableBody,
      theme: 'grid',
      styles: { valign: 'middle' },
      headStyles: { fillColor: [30, 41, 59] },
    });

    const fileDate = new Date().toLocaleDateString('en-CA');
    doc.save(`orders_report_${fileDate}.pdf`);
  };

  const buildOrderShareMessage = (targetOrders: any[]) => {
    const groupedByShop = new Map<string, {
      shopName: string;
      items: Map<string, { name: string; size: string; quantity: number }>;
    }>();

    targetOrders.forEach(order => {
      const shopInfo = usersMap.get(order.shopId);
      const shopName = shopInfo?.shopName || 'Unknown Shop';
      const shopKey = order.shopId || shopName;

      if (!groupedByShop.has(shopKey)) {
        groupedByShop.set(shopKey, {
          shopName,
          items: new Map(),
        });
      }

      const shopGroup = groupedByShop.get(shopKey)!;
      (order.items || []).forEach((item: any) => {
        const name = item.name || 'Item';
        const size = item.size || '';
        const itemKey = `${name}__${size}`;
        const existing = shopGroup.items.get(itemKey);
        if (existing) {
          existing.quantity += Number(item.quantity) || 0;
        } else {
          shopGroup.items.set(itemKey, {
            name,
            size,
            quantity: Number(item.quantity) || 0,
          });
        }
      });
    });

    return Array.from(groupedByShop.values())
      .map(group => {
        const underline = '-'.repeat(Math.min(Math.max(group.shopName.length + 2, 12), 30));
        const itemLines = Array.from(group.items.values()).map((item, idx) => {
          const parts = [
            `${idx + 1}. ${item.name}`,
            ...(item.size ? [item.size] : []),
            `Qty: ${item.quantity}`,
          ];
          return parts.join('    ');
        });
        return `*${group.shopName}*\n${underline}\n\n${itemLines.join('\n\n')}`;
      })
      .join('\n\n\n');
  };

  const handleOpenOrderShare = (targetOrders: any[], channel: 'sms' | 'whatsapp') => {
    if (!targetOrders || targetOrders.length === 0) {
      toast({ title: 'No Orders', description: 'There are no orders to send.' });
      return;
    }
    const text = buildOrderShareMessage(targetOrders);
    setOrderShareText(text);
    setOrderShareChannel(channel);
    setOrderShareDialogOpen(true);
  };

  const handleConfirmSendOrder = (channel: 'sms' | 'whatsapp') => {
    const message = orderShareText.trim();
    if (!message) return;

    try {
      if (orderRecipientPhone.trim()) {
        window.localStorage.setItem('pepsi_order_recipient_phone', orderRecipientPhone.trim());
      } else {
        window.localStorage.removeItem('pepsi_order_recipient_phone');
      }
    } catch {
      // ignore storage access errors
    }

    if (channel === 'whatsapp') {
      const digits = orderRecipientPhone.replace(/\D/g, '');
      const baseUrl = digits
        ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
        : 'https://wa.me/';
      window.open(`${baseUrl}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    } else {
      const cleanPhone = orderRecipientPhone.replace(/[^\d+,]/g, '');
      window.open(`sms:${cleanPhone}?body=${encodeURIComponent(message)}`, '_blank');
    }

    setOrderShareDialogOpen(false);
  };

  const handleCopyOrderText = async () => {
    if (!orderShareText.trim()) return;
    try {
      await navigator.clipboard.writeText(orderShareText);
      toast({ title: 'Copied', description: 'Order details copied to clipboard.' });
    } catch {
      toast({ variant: 'destructive', title: 'Copy Failed', description: 'Could not copy to clipboard.' });
    }
  };


  return (
    <Card className='print-only-card'>
      <CardHeader className="flex flex-col gap-4 no-print">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <CardTitle>All Customer Orders</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-[140px] h-9 bg-white"
                />
                {dateFilter && (
                  <Button
                    onClick={() => setDateFilter('')}
                    variant="ghost"
                    size="sm"
                    className="h-9 px-1.5 text-red-500 hover:text-red-700 hover:bg-transparent"
                  >
                    Clear
                  </Button>
                )}
              </div>
              <Button 
                  onClick={() => setStatusFilter('all')} 
                  variant={statusFilter === 'all' ? 'default' : 'outline'} 
                  size="sm"
              >
                  All Orders
              </Button>
              <Button 
                  onClick={() => setStatusFilter('Pending')} 
                  variant={statusFilter === 'Pending' ? 'default' : 'outline'} 
                  size="sm"
              >
                  <Filter className="mr-2 h-4 w-4" />
                  Pending
              </Button>
              <Button onClick={handleDownloadPdf} variant="outline" size="sm" disabled={filteredOrdersList.length === 0}>
                  <Download className="mr-2 h-4 w-4" />
                  PDF
              </Button>
              <Button
                  onClick={() => handleOpenOrderShare(filteredOrdersList, 'sms')}
                  variant="outline"
                  size="sm"
                  disabled={filteredOrdersList.length === 0}
              >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  SMS
              </Button>
              <Button
                  onClick={() => handleOpenOrderShare(filteredOrdersList, 'whatsapp')}
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                  disabled={filteredOrdersList.length === 0}
              >
                  <Smartphone className="mr-2 h-4 w-4" />
                  WhatsApp
              </Button>
          </div>
        </div>
        <div className="flex items-center gap-3 overflow-x-auto py-3 px-2 scrollbar-hide w-full">
            <Button
                onClick={() => setLocationFilter('all')}
                variant={locationFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                className="whitespace-nowrap rounded-full relative"
            >
                All Locations
            </Button>
            {locations.map((loc: string) => (
                <Button
                    key={loc}
                    onClick={() => setLocationFilter(loc)}
                    variant={locationFilter === loc ? 'default' : 'outline'}
                    size="sm"
                    className="whitespace-nowrap rounded-full relative"
                >
                    {loc}
                    {ordersCountByLocation.counts[loc] > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] flex items-center justify-center z-10 shadow-sm">
                            {ordersCountByLocation.counts[loc]}
                        </span>
                    )}
                </Button>
            ))}
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {loading && initialOrders.length === 0 ? (
            <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
          <Accordion type="multiple" className="w-full space-y-4 min-w-[600px] md:min-w-full">
            {ordersByDate.map(({ date, totalOrders, shops, hasPending }) => (
              <AccordionItem value={date} key={date} className="border-0 rounded-lg bg-white shadow-sm">
                <AccordionTrigger className="p-4 hover:no-underline no-print rounded-t-lg border-b">
                  <div className="flex w-full items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-gray-600" />
                        <span className="text-lg font-semibold text-left">{new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                         {hasPending && (
                            <span className="ml-2 inline-flex items-center gap-1.5 animate-blink text-red-600 font-bold">
                                <Clock className="h-4 w-4" />
                                Pending
                            </span>
                          )}
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="hidden sm:flex mr-2" onClick={(e) => e.stopPropagation()}>
                            <select
                                className="h-8 text-xs border border-input rounded-md px-2 bg-background hover:bg-accent hover:text-accent-foreground outline-none focus:ring-2 focus:ring-primary/50 transition-colors cursor-pointer"
                                onChange={(e) => {
                                    if (e.target.value) {
                                        handleBulkStatusChangeForDate(date, e.target.value);
                                        e.target.value = '';
                                    }
                                }}
                            >
                                <option value="">Bulk Update All...</option>
                                <option value="Pending">Mark All Pending</option>
                                <option value="Confirmed">Mark All Confirmed</option>
                                <option value="Delivered">Mark All Delivered</option>
                            </select>
                        </div>
                        <div className="hidden sm:flex mr-2" onClick={(e) => e.stopPropagation()}>
                            <select
                                className="h-8 text-xs border border-input rounded-md px-2 bg-background hover:bg-accent hover:text-accent-foreground outline-none focus:ring-2 focus:ring-primary/50 transition-colors cursor-pointer"
                                onChange={(e) => {
                                    if (e.target.value) {
                                        handleBulkSendSMS(date, e.target.value);
                                        e.target.value = '';
                                    }
                                }}
                            >
                                <option value="">Bulk SMS...</option>
                                <option value="delivery">Delivery Update</option>
                                <option value="holiday">Holiday Update</option>
                            </select>
                        </div>
                        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 hidden sm:flex mr-2 no-print cursor-pointer" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteDateOrders(date, totalOrders); }}>
                            <div role="button">
                                <Trash2 className="h-4 w-4" />
                            </div>
                        </Button>
                        <span className="px-3 py-1 text-sm font-bold text-primary bg-primary/10 rounded-full hidden sm:inline-block">{totalOrders} orders</span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="p-0">
                  <Accordion type="multiple" className="w-full">
                    {shops.map(({ shopInfo, orders }) => {
                      const hasPending = orders.some((order: any) => order.status === 'Pending');
                      return (
                      <AccordionItem value={shopInfo.id} key={shopInfo.id} className="border-t">
                         <div className="flex items-center p-4">
                          <AccordionTrigger className="p-0 hover:no-underline flex-grow">
                              <div className="flex justify-between w-full items-center pr-4">
                                  <div className='flex items-center gap-3'>
                                      <User className="h-5 w-5 text-gray-500" />
                                      <div className="text-left">
                                          <div className="font-semibold text-base">
                                            {shopInfo.shopName}
                                             {hasPending && (
                                              <span className="ml-2 inline-flex items-center gap-1.5 animate-blink text-red-600 font-bold">
                                                  <Clock className="h-4 w-4" />
                                                  Pending
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                              <span>{shopInfo.location}</span>
                                          </div>
                                      </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                      <div className="px-2 py-1 text-xs font-bold text-green-800 bg-green-100 rounded-full inline-block">{orders.length} order(s)</div>
                                      <Button asChild variant="outline" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50 no-print cursor-pointer" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDeleteShopOrders(shopInfo.id, date, orders.length); }}>
                                          <div role="button">
                                              <Trash2 className="h-4 w-4" />
                                          </div>
                                      </Button>
                                  </div>
                              </div>
                          </AccordionTrigger>
                            <div className="ml-2 flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                                {shopInfo.phoneNumber && (
                                    <>
                                        <a href={`tel:${shopInfo.phoneNumber}`}>
                                            <Button variant="outline" size="icon" className="h-8 w-8">
                                                <Phone className="h-4 w-4" />
                                                <span className="sr-only">Call {shopInfo.shopName}</span>
                                            </Button>
                                        </a>
                                        <div className="relative h-8 w-8" title="Send Delivery/Holiday SMS">
                                            <Button variant="outline" size="icon" className="h-8 w-8 absolute inset-0 pointer-events-none">
                                                <MessageSquare className="h-4 w-4" />
                                            </Button>
                                            <select
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                value=""
                                                onChange={(e) => {
                                                    if (e.target.value) {
                                                        handleSendSMS(shopInfo.phoneNumber, e.target.value, date);
                                                        e.target.value = '';
                                                    }
                                                }}
                                            >
                                                <option value="" disabled>Send SMS...</option>
                                                <option value="delivery">Delivery Update</option>
                                                <option value="holiday">Holiday Update</option>
                                            </select>
                                        </div>
                                    </>
                                )}
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    title={`Send ${shopInfo.shopName} order via SMS`}
                                    onClick={() => handleOpenOrderShare(orders, 'sms')}
                                >
                                    <Send className="h-4 w-4" />
                                    <span className="sr-only">Send order via SMS</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 text-green-600 border-green-600 hover:bg-green-50"
                                    title={`Send ${shopInfo.shopName} order via WhatsApp`}
                                    onClick={() => handleOpenOrderShare(orders, 'whatsapp')}
                                >
                                    <Smartphone className="h-4 w-4" />
                                    <span className="sr-only">Send order via WhatsApp</span>
                                </Button>
                            </div>
                        </div>
                        <AccordionContent className="pb-2 px-4 bg-gray-50/50">
                            {orders.map((order: any) => {
                                const totalAmount = order.items.reduce((acc: number, item: any) => acc + (item.quantity * (item.rate || 0)), 0);
                                return (
                                <div key={order.id} className="mb-4 border rounded-lg p-4 bg-white mt-2">
                                    <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                                        <div>
                                            <div className='flex items-center gap-2'>
                                                <Info className="h-4 w-4" />
                                                <span className="font-bold text-sm">Order ID:</span>
                                                <span className="font-mono text-xs">{order.id.substring(0,8)}</span>
                                            </div>
                                             <div className='flex items-center gap-2 mt-1 text-xs text-muted-foreground'>
                                                <Clock className="h-3 w-3" />
                                                <span>{order.createdAt?.toDate().toLocaleTimeString()}</span>
                                            </div>
                                        </div>
                                         <div className="text-right">
                                             <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusColors[order.status]}`}>
                                                {order.status}
                                             </span>
                                              <div className='flex items-center justify-end gap-2 mt-2 text-xs'>
                                                <CreditCard className="h-3 w-3" />
                                                <span>{order.paymentMethod} - </span>
                                                <span className={`font-semibold ${paymentStatusColors[order.paymentStatus]}`}>{order.paymentStatus}</span>
                                            </div>
                                         </div>
                                    </div>
                                    <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Product</TableHead>
                                                <TableHead>Size</TableHead>
                                                <TableHead className='text-center'>Qty</TableHead>
                                                <TableHead className='text-right'>Rate</TableHead>
                                                <TableHead className='text-right'>Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {order.items.map((item: any, index: number) => (
                                            <TableRow key={`${item.id}-${item.size}-${index}`}>
                                                <TableCell>{item.name}</TableCell>
                                                <TableCell>{item.size}</TableCell>
                                                <TableCell className='text-center'>{item.quantity}</TableCell>
                                                <TableCell className='text-right'>{item.rate?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) ?? 'N/A'}</TableCell>
                                                <TableCell className='text-right font-semibold'>{(item.quantity * (item.rate || 0)).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</TableCell>
                                            </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                    </div>
                                    <div className="flex justify-between items-center mt-4 border-t pt-3 flex-wrap gap-2">
                                        <div className="font-bold text-lg">
                                            Total: {totalAmount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                        </div>
                                        <div className="flex items-center gap-2 no-print">
                                            <Select onValueChange={(value) => handleStatusChange(order.id, value)} defaultValue={order.status}>
                                                <SelectTrigger className="w-[120px] h-9">
                                                <SelectValue placeholder="Status" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                <SelectItem value="Pending">Pending</SelectItem>
                                                <SelectItem value="Confirmed">Confirmed</SelectItem>
                                                <SelectItem value="Delivered">Delivered</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <Button variant="outline" size="icon" className="h-9 w-9 text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteSingleOrder(order.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )})}
                        </AccordionContent>
                      </AccordionItem>
                    )})}
                  </Accordion>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
      <Dialog open={smsDialogOpen} onOpenChange={setSmsDialogOpen}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md rounded-xl p-4 sm:p-6">
          <DialogHeader className="text-left pr-6">
            <DialogTitle>{smsType === 'holiday' ? 'Select Holiday Date' : 'Select Delivery Date'}</DialogTitle>
          </DialogHeader>
          <div className="py-3">
            <Input 
               type="date" 
               value={smsSelectedDate} 
               onChange={(e) => setSmsSelectedDate(e.target.value)} 
               className="w-full h-11 text-base sm:text-sm"
            />
          </div>
          <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-end">
            <Button variant="outline" className="h-10 sm:h-9" onClick={() => setSmsDialogOpen(false)}>Cancel</Button>
            <Button className="h-10 sm:h-9" onClick={confirmSendSMS} disabled={!smsSelectedDate}>Send SMS</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={orderShareDialogOpen} onOpenChange={setOrderShareDialogOpen}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-lg max-h-[90dvh] flex flex-col gap-3 rounded-xl p-4 sm:p-6">
          <DialogHeader className="text-left pr-6 shrink-0">
            <DialogTitle className="text-base sm:text-lg">
              Send Order Details ({orderShareChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'})
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 py-1 pr-0.5">
            <div className="space-y-1.5">
              <Label htmlFor="order-recipient-phone" className="text-sm">
                Send To (Phone Number - Optional)
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="order-recipient-phone"
                  type="tel"
                  inputMode="tel"
                  value={orderRecipientPhone}
                  onChange={(e) => setOrderRecipientPhone(e.target.value)}
                  placeholder="Phone number or leave blank to pick contact"
                  className="w-full h-11 sm:h-10 text-base sm:text-sm"
                />
                {orderRecipientPhone && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 sm:h-10 sm:w-10 shrink-0"
                    onClick={() => setOrderRecipientPhone('')}
                    title="Clear phone number"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Leave blank to pick any contact or group in WhatsApp/SMS, or enter a number to send directly.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="order-share-text" className="text-sm">
                Order Message (Shop Name, Items, ML & Quantity)
              </Label>
              <textarea
                id="order-share-text"
                rows={7}
                value={orderShareText}
                onChange={(e) => setOrderShareText(e.target.value)}
                className="flex min-h-[150px] sm:min-h-[190px] w-full rounded-md border border-input bg-background px-3 py-2.5 text-base sm:text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-mono leading-relaxed"
              />
            </div>
          </div>
          <DialogFooter className="shrink-0 pt-2 border-t flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end sm:space-x-0">
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:order-2">
              <Button
                type="button"
                className="h-11 sm:h-9 w-full sm:w-auto"
                variant={orderShareChannel === 'sms' ? 'default' : 'outline'}
                onClick={() => handleConfirmSendOrder('sms')}
                disabled={!orderShareText.trim()}
              >
                <MessageSquare className="mr-1.5 h-4 w-4" />
                Send SMS
              </Button>
              <Button
                type="button"
                className="h-11 sm:h-9 w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white"
                onClick={() => handleConfirmSendOrder('whatsapp')}
                disabled={!orderShareText.trim()}
              >
                <Smartphone className="mr-1.5 h-4 w-4" />
                WhatsApp
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:order-1 sm:mr-auto">
              <Button
                type="button"
                variant="outline"
                className="h-10 sm:h-9 w-full sm:w-auto"
                onClick={() => setOrderShareDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 sm:h-9 w-full sm:w-auto"
                onClick={handleCopyOrderText}
                disabled={!orderShareText.trim()}
              >
                <Copy className="mr-1.5 h-4 w-4" />
                Copy
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
