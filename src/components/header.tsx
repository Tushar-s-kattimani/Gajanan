'use client';

import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Menu, Search, X, Sparkles, CheckCircle2 } from 'lucide-react';
import { useCart } from '@/context/cart-context';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/use-toast';
import { useEffect, useRef, useState } from 'react';
import { placeShopOrder } from '@/lib/place-order';
import { PlaceOrderAction } from '@/components/place-order-action';

export function Header({
  onMenuClick,
  searchQuery,
  setSearchQuery,
  onNavigate,
}: {
  onMenuClick?: () => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onNavigate?: (section: string) => void;
}) {
  const { user, role } = useUser();
  const { cart, updateQuantity, clearCart } = useCart();
  const { toast } = useToast();
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cartPop, setCartPop] = useState(false);

  const cartItems = cart;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const prevCountRef = useRef(cartCount);

  useEffect(() => {
    if (cartCount > prevCountRef.current) {
      setCartPop(true);
      const t = setTimeout(() => setCartPop(false), 450);
      prevCountRef.current = cartCount;
      return () => clearTimeout(t);
    }
    prevCountRef.current = cartCount;
  }, [cartCount]);

  const placeOrder = async () => {
    if (isPlacingOrder) return;
    setIsPlacingOrder(true);

    const result = await placeShopOrder(user ? { uid: user.uid, email: user.email } : null, cart);

    if (result.ok) {
      toast({ title: 'Order Placed!', description: 'Your wholesale order has been submitted successfully.' });
      clearCart();
      setSheetOpen(false);
      onNavigate?.('order_history');
    } else {
      toast({
        variant: 'destructive',
        title: result.code === 'incomplete-profile' ? 'Incomplete Profile' : 'Order Failed',
        description: result.message,
        duration: 5000,
      });
      if (result.code === 'incomplete-profile') {
        setSheetOpen(false);
        onNavigate?.('profile');
      }
    }
    setIsPlacingOrder(false);
  };

  const isShop = role === 'shop';

  return (
    <header
      className={
        isShop
          ? 'sticky top-0 z-30 flex h-20 shrink-0 items-center justify-between border-b border-blue-100/80 bg-white/85 backdrop-blur-xl px-4 sm:px-6 md:px-10 shadow-sm no-print'
          : 'flex h-20 shrink-0 items-center justify-between border-b bg-white px-4 sm:px-6 md:px-10 no-print'
      }
    >
      <div className="flex items-center gap-3 sm:gap-4 overflow-hidden">
        <Button
          variant="outline"
          size="icon"
          className="md:hidden flex-shrink-0 rounded-xl border-blue-200 hover:bg-blue-50"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
        <div className="overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center md:gap-2.5">
            <h1 className="text-base sm:text-xl lg:text-2xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#004B93] via-blue-600 to-indigo-700 leading-tight truncate">
              {role === 'admin' ? 'Admin Console' : 'Gajanan Enterprises'}
            </h1>
            {isShop && (
              <span className="hidden xl:inline-flex items-center gap-1 w-fit rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 px-2.5 py-0.5 text-xs font-bold text-blue-700 shadow-sm shrink-0">
                <Sparkles className="h-3 w-3 text-rose-500" />
                Ghataprabha
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5 truncate hidden sm:block">
            Welcome, <span className="font-semibold text-gray-700">{user?.email}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 justify-end flex-1 ml-2 sm:ml-4">
        {setSearchQuery && isShop && (
          <div className="relative flex-1 min-w-[120px] max-w-[200px] sm:max-w-[260px] lg:max-w-sm transition-all group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
            <Input
              type="text"
              placeholder="Search drinks, sizes..."
              className="w-full pl-9 pr-8 h-9 sm:h-10 bg-slate-50/90 border-slate-200 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-blue-500/30 focus-visible:border-blue-500 rounded-full shadow-sm text-xs sm:text-sm transition-all"
              value={searchQuery || ''}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 rounded-full p-0.5"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        )}

        {isShop && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                className={`relative flex-shrink-0 h-11 sm:h-12 px-3 sm:px-4 bg-gradient-to-r from-[#004B93] to-blue-600 hover:from-[#003a75] hover:to-blue-700 border-0 text-white shadow-md shadow-blue-600/20 hover:shadow-lg transition-all duration-300 rounded-full hover:scale-105 ${
                  cartPop ? 'animate-cart-pop' : ''
                }`}
              >
                <ShoppingCart className="h-5 w-5 sm:mr-2" />
                <span className="hidden sm:inline font-bold text-sm">
                  {cartCount > 0 ? `₹${cartTotal.toLocaleString('en-IN')}` : 'Cart'}
                </span>
                {cartItems.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] px-1 items-center justify-center rounded-full bg-rose-500 text-[11px] font-extrabold text-white shadow-md border-2 border-white">
                    {cartCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent className="flex w-full flex-col sm:max-w-lg">
              <SheetHeader className="border-b pb-4">
                <SheetTitle className="text-2xl font-extrabold flex items-center gap-2 text-slate-900">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <ShoppingCart className="h-5 w-5" />
                  </span>
                  Your Cart
                  {cartCount > 0 && (
                    <span className="ml-auto text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-200">
                      {cartCount} {cartCount === 1 ? 'item' : 'items'}
                    </span>
                  )}
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto pr-2 py-4">
                {cartItems.length > 0 ? (
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-2xl bg-slate-50/80 hover:bg-blue-50/40 p-3 shadow-sm border border-slate-200/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.imageUrl && (
                            <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center border border-slate-200 overflow-hidden flex-shrink-0 shadow-sm">
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain p-1.5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-gray-900 line-clamp-1">
                              {item.name} <span className="text-gray-500 font-medium">({item.size})</span>
                            </p>
                            <p className="text-xs text-gray-500 font-medium mt-0.5">
                              {item.quantity} × ₹{Number(item.rate).toLocaleString('en-IN')} ={' '}
                              <span className="text-blue-700 font-bold">
                                ₹{(item.quantity * item.rate).toLocaleString('en-IN')}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 bg-white rounded-full border border-slate-200 p-1 shadow-sm ml-2 shrink-0">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 rounded-full text-gray-600 hover:bg-blue-50 hover:text-blue-700"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            -
                          </Button>
                          <span className="w-6 text-center text-sm font-bold text-gray-900">{item.quantity}</span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 rounded-full text-gray-600 hover:bg-blue-50 hover:text-blue-700"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="h-20 w-20 rounded-full bg-blue-50 flex items-center justify-center mb-4">
                      <ShoppingCart className="h-9 w-9 text-blue-400" />
                    </div>
                    <p className="text-lg font-bold text-slate-800">Your cart is empty</p>
                    <p className="text-sm text-slate-500 mt-1">Browse products and add cases to place an order.</p>
                  </div>
                )}
              </div>
              {cartItems.length > 0 && (
                <SheetFooter className="mt-auto border-t pt-4">
                  <div className="w-full space-y-3">
                    <div className="flex items-center justify-between text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3.5 py-2 rounded-xl">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        Free Wholesale Delivery Applied
                      </span>
                      <span className="font-bold">COD Ready</span>
                    </div>
                    <div className="flex justify-between items-center text-xl font-black text-gray-900 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-200/70 shadow-sm">
                      <span>Total Amount</span>
                      <span className="text-blue-700">₹{cartTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <PlaceOrderAction
                      onPlaceOrder={placeOrder}
                      onClearCart={clearCart}
                      isPlacingOrder={isPlacingOrder}
                      label="Place Order (Cash on Delivery)"
                    />
                  </div>
                </SheetFooter>
              )}
            </SheetContent>
          </Sheet>
        )}
      </div>
    </header>
  );
}
