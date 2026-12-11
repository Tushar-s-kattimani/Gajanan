'use client';

import { useCart } from '@/context/cart-context';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import {
  Plus,
  Minus,
  Image as ImageIcon,
  PackagePlus,
  Sparkles,
  Flame,
  ShoppingCart,
  Check,
  Tag,
  ShieldCheck,
  Trash2,
  ArrowRight,
  SearchX,
  PartyPopper,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { Input } from '@/components/ui/input';
import { getCleanImageUrl } from '@/lib/utils';
import { placeShopOrder } from '@/lib/place-order';
import { PlaceOrderAction } from '@/components/place-order-action';

const calculateDiscount = (mrp: number, rate: number) => {
  if (!mrp || mrp <= rate) return 0;
  return Math.round(((mrp - rate) / mrp) * 100);
};

const HERO_BUBBLES = [
  { left: '8%', size: 'w-2.5 h-2.5', delay: '0s', duration: '5s' },
  { left: '24%', size: 'w-4 h-4', delay: '1.1s', duration: '6.2s' },
  { left: '45%', size: 'w-2 h-2', delay: '2s', duration: '4.6s' },
  { left: '68%', size: 'w-3.5 h-3.5', delay: '0.7s', duration: '5.7s' },
  { left: '86%', size: 'w-5 h-5', delay: '1.6s', duration: '6.8s' },
];

const CountdownTimer = ({ expiry }: { expiry: number }) => {
  const [timeLeft, setTimeLeft] = useState(Math.max(0, expiry - Date.now()));

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(Math.max(0, expiry - Date.now()));
    }, 1000);
    return () => clearInterval(interval);
  }, [expiry]);

  if (timeLeft <= 0) return null;

  const hours = Math.floor(timeLeft / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  return (
    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full shadow-sm w-fit mt-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
      <span>
        {hours}h {minutes}m {seconds}s left
      </span>
    </div>
  );
};

export function NewOrder({
  products: initialProducts = [],
  loading,
  searchQuery = '',
  setSearchQuery,
  onNavigate,
}: {
  products: any[];
  loading: boolean;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  onNavigate?: (section: string) => void;
}) {
  const { user } = useUser();
  const { cart, addToCart, updateQuantity, clearCart } = useCart();
  const { toast } = useToast();
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [addedFlash, setAddedFlash] = useState<{ [key: string]: boolean }>({});
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderPlacedSuccess, setOrderPlacedSuccess] = useState(false);

  const [shopUser, setShopUser] = useState<any>(null);
  const [adSettings, setAdSettings] = useState<any>(null);

  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [quickFilter, setQuickFilter] = useState<'all' | 'offers' | 'in_stock'>('all');

  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'categories'), (docSnap) => {
      if (docSnap.exists()) {
        const rawList = docSnap.data().list || [];
        const parsedList = rawList.map((item: any) =>
          typeof item === 'string' ? { name: item, imageUrl: '' } : item
        );
        setCategories(parsedList);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setShopUser(docSnap.data());
      }
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'advertisement'), (docSnap) => {
      if (docSnap.exists()) {
        setAdSettings(docSnap.data());
      }
    });
    return () => unsub();
  }, []);

  const effectiveAdSettings = shopUser?.customAd?.isCustom
    ? { isActive: true, ...shopUser.customAd }
    : adSettings;

  const cartTotal = cart.reduce((total, item) => total + (item.rate || 0) * item.quantity, 0);
  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  const cartQuantitiesById = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const products = useMemo(() => {
    if (!initialProducts) return [];
    return initialProducts.map((p) => {
      const cleaned = getCleanImageUrl(p.imageUrl);
      return {
        ...p,
        imageUrl: cleaned || '/default_bottle.png',
        'data-ai-hint': 'soda bottle',
      };
    });
  }, [initialProducts]);

  const activeOfferCount = useMemo(() => {
    const now = Date.now();
    return products.filter((p) => p.offerExpiry && p.offerRate && p.offerExpiry > now).length;
  }, [products]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      if (p.category) {
        map[p.category] = (map[p.category] || 0) + 1;
      }
    }
    return map;
  }, [products]);

  const handleQuantityChange = (productId: string, value: string | number) => {
    if (value === '') {
      setQuantities((prev) => ({ ...prev, [productId]: '' as any }));
      return;
    }
    const newQuantity = Number(value);
    if (!isNaN(newQuantity) && newQuantity >= 0) {
      setQuantities((prev) => ({ ...prev, [productId]: newQuantity }));
    }
  };

  const handleClearCart = () => {
    clearCart();
    setQuantities({});
  };

  const filteredProducts = useMemo(() => {
    let filtered = products;
    if (selectedCategory !== 'All') {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }
    if (quickFilter === 'offers') {
      const now = Date.now();
      filtered = filtered.filter((p) => p.offerExpiry && p.offerRate && p.offerExpiry > now);
    } else if (quickFilter === 'in_stock') {
      filtered = filtered.filter((p) => p.stock > 0);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.size?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [products, selectedCategory, quickFilter, searchQuery]);

  const handleAddToCart = (product: any, explicitQty?: number) => {
    const quantityToAdd = explicitQty ?? (quantities[product.id] || 1);
    if (isNaN(quantityToAdd) || quantityToAdd < 1) {
      toast({ variant: 'destructive', title: 'Invalid Quantity', description: 'Please enter a valid quantity.' });
      return;
    }
    const alreadyInCart = cartQuantitiesById[product.id] || 0;
    if (quantityToAdd + alreadyInCart > product.stock) {
      toast({
        variant: 'destructive',
        title: 'Insufficient Stock',
        description: `Only ${product.stock} units available (${alreadyInCart} already in cart).`,
      });
      return;
    }

    let activeRate = product.rate;
    if (product.offerExpiry && product.offerRate && product.offerExpiry > Date.now()) {
      activeRate = product.offerRate;
    }

    setOrderPlacedSuccess(false);
    addToCart({ ...product, rate: activeRate }, quantityToAdd);
    setQuantities((prev) => ({ ...prev, [product.id]: 1 }));

    setAddedFlash((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedFlash((prev) => ({ ...prev, [product.id]: false }));
    }, 1100);
  };

  const handlePlaceOrder = async () => {
    if (isPlacingOrder) return;
    setIsPlacingOrder(true);

    const result = await placeShopOrder(user ? { uid: user.uid, email: user.email } : null, cart);

    if (result.ok) {
      toast({
        title: 'Order Placed!',
        description: 'Your wholesale order has been confirmed and sent for dispatch.',
      });
      clearCart();
      setQuantities({});
      setOrderPlacedSuccess(true);
    } else {
      toast({
        variant: 'destructive',
        title: result.code === 'incomplete-profile' ? 'Incomplete Profile' : 'Order Failed',
        description: result.message,
        duration: 5000,
      });
      if (result.code === 'incomplete-profile') {
        onNavigate?.('profile');
      }
    }
    setIsPlacingOrder(false);
  };

  const storeGreetingName = shopUser?.shopName || shopUser?.profileName || 'Retail Partner';

  return (
    <div className="space-y-6">
      {/* Animated Storefront Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#05183b] via-[#0b398d] to-[#1e56d9] animate-gradient-shift text-white p-5 sm:p-7 shadow-xl shadow-blue-900/15 border border-white/10 animate-card-enter">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {HERO_BUBBLES.map((b, i) => (
            <span
              key={i}
              style={{ left: b.left, animationDelay: b.delay, animationDuration: b.duration }}
              className={`absolute bottom-0 ${b.size} rounded-full bg-white/20 animate-bubble-rise`}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-24 -bottom-16 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200 border border-white/15 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              PepsiCo Authorized Wholesale Storefront
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Stock Up Faster, {storeGreetingName}
            </h2>
            <p className="text-sm sm:text-base text-blue-100/90 max-w-xl">
              Fresh inventory, exclusive wholesale case rates, and zero-fee Cash on Delivery straight to your shop.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 text-center transition-transform hover:scale-105">
              <p className="text-lg sm:text-2xl font-black text-white">{products.length}</p>
              <p className="text-[10px] sm:text-xs font-medium text-sky-200">Products</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 text-center transition-transform hover:scale-105">
              <p className="text-lg sm:text-2xl font-black text-amber-300">{activeOfferCount}</p>
              <p className="text-[10px] sm:text-xs font-medium text-sky-200">Flash Deals</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2.5 text-center transition-transform hover:scale-105">
              <p className="text-lg sm:text-2xl font-black text-emerald-300">FREE</p>
              <p className="text-[10px] sm:text-xs font-medium text-sky-200">Delivery</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Top Advertisement Banner */}
          {effectiveAdSettings?.isActive && (
            <div className="overflow-hidden rounded-2xl animate-card-enter">
              <div className="animate-ad-slide">
                {effectiveAdSettings.type === 'image' && effectiveAdSettings.imageUrl ? (
                  <div className="w-full h-36 sm:h-52 md:h-64 rounded-2xl overflow-hidden bg-slate-100 border border-blue-200 shadow-lg">
                    <img
                      src={getCleanImageUrl(effectiveAdSettings.imageUrl)}
                      alt="Advertisement"
                      className="w-full h-full object-cover animate-item-float"
                    />
                  </div>
                ) : effectiveAdSettings.type === 'product' && effectiveAdSettings.productId ? (
                  (() => {
                    const adProduct = products.find((p) => p.id === effectiveAdSettings.productId);
                    if (!adProduct) return null;
                    const hasActiveAdOffer =
                      adProduct.offerExpiry && adProduct.offerRate && adProduct.offerExpiry > Date.now();
                    const displayAdRate = hasActiveAdOffer ? adProduct.offerRate : adProduct.rate;
                    return (
                      <div className="w-full relative rounded-2xl overflow-hidden bg-gradient-to-r from-blue-50 via-indigo-50 to-sky-50 border border-blue-200/80 p-5 sm:p-6 flex items-center justify-between shadow-md hover:shadow-xl transition-all duration-300">
                        <div className="flex-1 min-w-0 pr-3">
                          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#2874f0] to-indigo-600 text-white text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full uppercase mb-2 shadow-sm">
                            <Flame className="h-3 w-3 text-amber-300" />
                            Promoted Deal
                          </span>
                          <h3 className="text-lg sm:text-2xl font-extrabold text-slate-900 mb-1.5 truncate">
                            {adProduct.name}
                          </h3>
                          <div className="mb-3 flex flex-wrap gap-2">
                            <span className="inline-block border border-blue-200 bg-white px-3 py-1 rounded-full text-xs sm:text-sm font-bold text-blue-700 shadow-sm">
                              {adProduct.size}
                            </span>
                            {adProduct.piecesPerBox ? (
                              <span className="inline-block border border-blue-200 bg-white px-3 py-1 rounded-full text-xs sm:text-sm font-bold text-blue-700 shadow-sm">
                                {adProduct.piecesPerBox} pcs/box
                              </span>
                            ) : null}
                          </div>
                          <div className="flex flex-col gap-1 mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-2xl sm:text-3xl font-black text-[#004B93]">
                                ₹{Number(displayAdRate).toLocaleString('en-IN')}
                              </span>
                              {hasActiveAdOffer && (
                                <span className="text-sm sm:text-base text-gray-400 line-through">
                                  ₹{Number(adProduct.rate).toLocaleString('en-IN')}
                                </span>
                              )}
                              {adProduct.mrp > displayAdRate && (
                                <>
                                  {!hasActiveAdOffer && (
                                    <span className="text-sm sm:text-base text-gray-500 line-through">
                                      ₹{Number(adProduct.mrp).toLocaleString('en-IN')}
                                    </span>
                                  )}
                                  <span className="text-xs sm:text-sm font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                    {calculateDiscount(adProduct.mrp, displayAdRate)}% OFF
                                  </span>
                                </>
                              )}
                            </div>
                            {hasActiveAdOffer && <CountdownTimer expiry={adProduct.offerExpiry} />}
                          </div>
                          {adProduct.stock > 0 && (
                            <Button
                              size="sm"
                              onClick={() => handleAddToCart(adProduct, 1)}
                              className="shimmer-sweep-btn rounded-full bg-[#004B93] hover:bg-blue-700 text-white font-bold px-4 shadow-md"
                            >
                              <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
                              Add Deal to Cart
                            </Button>
                          )}
                        </div>
                        {adProduct.imageUrl && (
                          <div className="w-24 h-24 sm:w-40 sm:h-40 flex-shrink-0 ml-2 bg-white rounded-3xl p-2 sm:p-3 border border-blue-200 shadow-md flex items-center justify-center">
                            <img
                              src={getCleanImageUrl(adProduct.imageUrl)}
                              alt={adProduct.name}
                              className="w-full h-full object-contain animate-item-float"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : null}
              </div>
            </div>
          )}

          {/* Animated Categories Strip */}
          {categories.length > 0 && (
            <div className="bg-white/90 backdrop-blur-md py-4 px-3 sm:px-5 shadow-sm rounded-2xl border border-slate-200/80 overflow-hidden animate-card-enter">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-blue-600" />
                  Browse Categories
                </span>
                <span className="text-xs font-medium text-slate-400">{categories.length + 1} collections</span>
              </div>
              <div className="flex items-start gap-3 sm:gap-5 overflow-x-auto no-scrollbar pb-1 pt-1">
                <button
                  onClick={() => setSelectedCategory('All')}
                  className={`flex flex-col items-center gap-2 group w-[76px] sm:w-[88px] flex-shrink-0 cursor-pointer transition-transform duration-300 ${
                    selectedCategory === 'All' ? 'scale-105' : 'hover:-translate-y-1'
                  }`}
                >
                  <div
                    className={`relative h-[62px] w-[62px] sm:h-[72px] sm:w-[72px] rounded-2xl flex items-center justify-center transition-all duration-300 shadow-sm ${
                      selectedCategory === 'All'
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white ring-2 ring-blue-500 ring-offset-2 shadow-lg shadow-blue-500/25'
                        : 'bg-slate-50 border border-slate-200 text-slate-500 group-hover:border-blue-300 group-hover:bg-blue-50/60 group-hover:shadow-md'
                    }`}
                  >
                    <PackagePlus className="h-7 w-7 sm:h-8 sm:w-8" />
                    <span
                      className={`absolute -top-1.5 -right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-sm ${
                        selectedCategory === 'All'
                          ? 'bg-rose-500 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {products.length}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] sm:text-xs text-center line-clamp-2 leading-tight tracking-tight ${
                      selectedCategory === 'All' ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
                    }`}
                  >
                    All Products
                  </span>
                </button>

                {categories.map((cat, idx) => {
                  const isSelected = selectedCategory === cat.name;
                  const count = categoryCounts[cat.name] || 0;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`flex flex-col items-center gap-2 group w-[76px] sm:w-[88px] flex-shrink-0 cursor-pointer transition-transform duration-300 ${
                        isSelected ? 'scale-105' : 'hover:-translate-y-1'
                      }`}
                    >
                      <div
                        className={`relative h-[62px] w-[62px] sm:h-[72px] sm:w-[72px] rounded-2xl flex items-center justify-center transition-all duration-300 p-1 shadow-sm ${
                          isSelected
                            ? 'bg-gradient-to-br from-blue-600 to-indigo-600 ring-2 ring-blue-500 ring-offset-2 shadow-lg shadow-blue-500/25'
                            : 'bg-slate-50 border border-slate-200 group-hover:border-blue-300 group-hover:shadow-md'
                        }`}
                      >
                        <div className="h-full w-full rounded-xl overflow-hidden bg-white flex items-center justify-center">
                          {cat.imageUrl ? (
                            <img
                              src={getCleanImageUrl(cat.imageUrl)}
                              alt={cat.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                          ) : (
                            <span
                              className={`font-extrabold text-2xl uppercase ${
                                isSelected ? 'text-blue-600' : 'text-slate-400'
                              }`}
                            >
                              {cat.name.charAt(0)}
                            </span>
                          )}
                        </div>
                        {count > 0 && (
                          <span
                            className={`absolute -top-1.5 -right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-sm ${
                              isSelected
                                ? 'bg-rose-500 text-white'
                                : 'bg-white text-slate-600 border border-slate-200'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] sm:text-xs text-center line-clamp-2 leading-tight tracking-tight ${
                          isSelected ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
                        }`}
                      >
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Product Catalog Header & Quick Filters */}
          <Card className="shadow-none border-none bg-transparent">
            <CardHeader className="px-0 pt-0 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
                    <span>Available Products</span>
                    <span className="rounded-full bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-0.5">
                      {filteredProducts.length}
                    </span>
                  </CardTitle>
                  {searchQuery.trim() && (
                    <p className="text-xs text-slate-500 mt-1">
                      Showing results for <span className="font-semibold text-blue-700">&ldquo;{searchQuery}&rdquo;</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setQuickFilter('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                      quickFilter === 'all'
                        ? 'bg-[#004B93] text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    All
                  </button>
                  {activeOfferCount > 0 && (
                    <button
                      onClick={() => setQuickFilter('offers')}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                        quickFilter === 'offers'
                          ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm'
                          : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Hot Deals ({activeOfferCount})
                    </button>
                  )}
                  <button
                    onClick={() => setQuickFilter('in_stock')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                      quickFilter === 'in_stock'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    In Stock
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="px-0">
              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                  {[...Array(6)].map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-3 animate-pulse shadow-sm"
                    >
                      <div className="h-36 sm:h-44 rounded-xl bg-slate-100" />
                      <div className="h-4 w-3/4 rounded bg-slate-200" />
                      <div className="h-3 w-1/2 rounded bg-slate-100" />
                      <div className="h-9 w-full rounded-xl bg-slate-200" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-3xl bg-white border border-slate-200/80 shadow-sm animate-card-enter">
                  <div className="h-16 w-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
                    <SearchX className="h-8 w-8 text-blue-500" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">No matching products</h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-sm">
                    Try switching categories or clearing your search filter to see the full catalog.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4 rounded-full border-blue-200 text-blue-700 hover:bg-blue-50"
                    onClick={() => {
                      setSelectedCategory('All');
                      setQuickFilter('all');
                      setSearchQuery?.('');
                    }}
                  >
                    Reset Filters
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                  {filteredProducts.map((product, idx) => {
                    const hasActiveOffer =
                      product.offerExpiry && product.offerRate && product.offerExpiry > Date.now();
                    const displayRate = hasActiveOffer ? product.offerRate : product.rate;
                    const discountPct = calculateDiscount(product.mrp, displayRate);
                    const currentQty = product.id in quantities ? quantities[product.id] : 1;
                    const inCartQty = cartQuantitiesById[product.id] || 0;
                    const isJustAdded = addedFlash[product.id];

                    return (
                      <Card
                        key={product.id}
                        style={{ animationDelay: `${Math.min(idx * 45, 450)}ms` }}
                        className={`animate-card-enter group flex flex-col bg-white overflow-hidden transition-all duration-300 rounded-2xl border ${
                          product.isAd
                            ? 'ad-card border-amber-300'
                            : 'border-slate-200/90 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-blue-600/10 hover:border-blue-300/80'
                        }`}
                      >
                        {product.isAd && (
                          <div className="ad-banner flex items-center justify-center gap-1.5 text-white text-[10px] font-extrabold py-1 px-2 uppercase tracking-wider">
                            <Sparkles className="h-3 w-3 ad-star" />
                            <span>Featured Spotlight</span>
                          </div>
                        )}

                        <div
                          className={`relative h-36 sm:h-48 w-full flex items-center justify-center p-4 overflow-hidden ${
                            product.isAd
                              ? 'ad-image-container'
                              : 'bg-gradient-to-b from-slate-50/80 via-white to-white'
                          }`}
                        >
                          {/* Hover spotlight glow behind bottle */}
                          <div className="pointer-events-none absolute inset-6 rounded-full bg-blue-400/0 group-hover:bg-blue-400/10 blur-xl transition-all duration-500" />

                          {discountPct > 0 && (
                            <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-0.5 shadow-sm">
                              {discountPct}% OFF
                            </span>
                          )}

                          {inCartQty > 0 && (
                            <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 shadow-sm animate-in zoom-in-75 duration-200">
                              In Cart: {inCartQty}
                            </span>
                          )}

                          {product.imageUrl &&
                          !product.imageUrl.startsWith('file:///') &&
                          !product.imageUrl.match(/^[a-zA-Z]:[/]/) ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="relative z-[1] max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-2 drop-shadow-sm"
                              data-ai-hint={product['data-ai-hint']}
                            />
                          ) : (
                            <ImageIcon className="h-12 w-12 text-slate-200" />
                          )}

                          {product.isAd && (
                            <div className="absolute bottom-2 left-2 bg-white/95 text-orange-600 px-2 py-0.5 rounded-full text-[9px] font-extrabold border border-orange-200 shadow-sm">
                              PROMOTED
                            </div>
                          )}
                        </div>

                        <div className="p-3.5 sm:p-4 flex flex-col flex-grow bg-white border-t border-slate-100">
                          <h3 className="font-bold text-sm sm:text-base text-slate-800 line-clamp-2 group-hover:text-blue-700 transition-colors leading-snug">
                            {product.name}
                          </h3>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="inline-block border border-slate-200 bg-slate-50 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold text-slate-700">
                              {product.size}
                            </span>
                            {product.piecesPerBox ? (
                              <span className="inline-block border border-blue-100 bg-blue-50/70 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold text-blue-700">
                                {product.piecesPerBox} pcs/box
                              </span>
                            ) : null}
                          </div>

                          {displayRate != null && (
                            <div className="mt-2.5 flex items-baseline flex-wrap gap-1.5">
                              <span
                                className={`font-black text-lg sm:text-xl ${
                                  product.isAd ? 'ad-price' : 'text-slate-900'
                                }`}
                              >
                                ₹{Number(displayRate).toLocaleString('en-IN')}
                              </span>
                              {hasActiveOffer && (
                                <span className="text-xs text-slate-400 line-through">
                                  ₹{Number(product.rate).toLocaleString('en-IN')}
                                </span>
                              )}
                              {product.mrp > displayRate && !hasActiveOffer && (
                                <span className="text-xs text-slate-400 line-through">
                                  ₹{Number(product.mrp).toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>
                          )}

                          {hasActiveOffer && <CountdownTimer expiry={product.offerExpiry} />}

                          <div className="flex-grow" />

                          <div className="mt-2.5 flex items-center justify-between">
                            {product.stock <= 5 && product.stock > 0 ? (
                              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                                Only {product.stock} left
                              </span>
                            ) : product.stock === 0 ? (
                              <span className="text-[10px] sm:text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                                Out of Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-semibold text-emerald-700">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                In Stock
                              </span>
                            )}
                          </div>
                        </div>

                        <CardFooter
                          className={`flex-col items-stretch p-3.5 sm:p-4 pt-0 bg-white ${
                            product.isAd ? 'ad-footer pt-3' : ''
                          }`}
                        >
                          {product.stock > 0 ? (
                            <div className="flex flex-col gap-2 w-full">
                              <div className="flex w-full items-center justify-center gap-1.5 bg-slate-50 rounded-xl p-1 border border-slate-200/80">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-lg text-slate-700 hover:bg-white hover:shadow-sm shrink-0"
                                  onClick={() =>
                                    handleQuantityChange(product.id, Math.max(1, (Number(currentQty) || 1) - 1))
                                  }
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </Button>
                                <Input
                                  type="number"
                                  min="1"
                                  value={currentQty}
                                  onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                                  className="w-full h-7 text-center font-bold text-sm border-0 bg-transparent px-1 focus-visible:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-lg text-slate-700 hover:bg-white hover:shadow-sm shrink-0"
                                  onClick={() =>
                                    handleQuantityChange(product.id, (Number(currentQty) || 1) + 1)
                                  }
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </Button>
                              </div>

                              <Button
                                size="sm"
                                onClick={() => handleAddToCart(product)}
                                className={`shimmer-sweep-btn w-full h-9 text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-all duration-300 active:scale-95 ${
                                  isJustAdded
                                    ? 'bg-emerald-600 hover:bg-emerald-600 text-white shadow-emerald-500/30'
                                    : 'bg-gradient-to-r from-[#004B93] to-blue-600 hover:from-[#003a75] hover:to-blue-700 text-white shadow-blue-600/20'
                                }`}
                              >
                                {isJustAdded ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <Check className="h-4 w-4" />
                                    Added!
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5">
                                    <ShoppingCart className="h-3.5 w-3.5" />
                                    Add to Cart
                                  </span>
                                )}
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              disabled
                              variant="outline"
                              className="w-full h-9 text-xs sm:text-sm border-slate-200 text-slate-400 bg-slate-50 rounded-xl"
                            >
                              Out of stock
                            </Button>
                          )}
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sticky Order Summary / Cart Panel */}
        <div className="lg:sticky top-[96px] self-start animate-card-enter">
          <Card className="overflow-hidden shadow-xl shadow-blue-950/5 border border-slate-200/90 rounded-2xl bg-white/95 backdrop-blur-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#004B93] via-blue-500 to-rose-500 animate-gradient-shift" />
            <CardHeader className="border-b border-slate-100 bg-white pb-3.5 pt-4 px-5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-blue-600" />
                  Order Summary
                </CardTitle>
                {cartItemCount > 0 && (
                  <span className="rounded-full bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-0.5 text-xs font-bold">
                    {cartItemCount} {cartItemCount === 1 ? 'unit' : 'units'}
                  </span>
                )}
              </div>
            </CardHeader>

            <CardContent className="px-5 pt-4 pb-5">
              {orderPlacedSuccess && cart.length === 0 ? (
                <div className="py-10 flex flex-col items-center justify-center text-center space-y-3 animate-card-enter">
                  <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
                    <PartyPopper className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">Order Confirmed!</h3>
                  <p className="text-sm text-slate-500 max-w-xs">
                    Your order has been submitted with Cash on Delivery. Track it anytime in My Orders.
                  </p>
                  {onNavigate && (
                    <Button
                      onClick={() => onNavigate('order_history')}
                      className="mt-2 rounded-full bg-[#004B93] hover:bg-blue-700 text-white font-bold px-5"
                    >
                      <span>View My Orders</span>
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Button>
                  )}
                </div>
              ) : cart.length > 0 ? (
                <div className="space-y-4">
                  <div className="max-h-72 overflow-y-auto pr-1 space-y-2.5">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50/80 border border-slate-200/70 p-2.5 transition-colors hover:bg-blue-50/40"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {item.imageUrl && (
                            <div className="h-10 w-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                              <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain p-1" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-xs sm:text-sm text-slate-800 line-clamp-1">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              ₹{Number(item.rate || 0).toLocaleString('en-IN')} / unit
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <p className="font-extrabold text-sm text-slate-900">
                            ₹{Number((item.rate || 0) * item.quantity).toLocaleString('en-IN')}
                          </p>
                          <div className="flex items-center gap-1">
                            <div className="flex items-center rounded-full bg-white border border-slate-200 px-1">
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="px-1.5 text-xs font-bold text-slate-600 hover:text-blue-600"
                                aria-label="Decrease quantity"
                              >
                                -
                              </button>
                              <span className="px-1.5 text-xs font-bold text-slate-900">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="px-1.5 text-xs font-bold text-slate-600 hover:text-blue-600"
                                aria-label="Increase quantity"
                              >
                                +
                              </button>
                            </div>
                            <button
                              onClick={() => updateQuantity(item.id, 0)}
                              className="text-slate-400 hover:text-rose-500 p-1 transition-colors"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-dashed border-slate-200 space-y-2.5 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Subtotal ({cartItemCount} units)</span>
                      <span className="font-semibold text-slate-900">₹{cartTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Wholesale Delivery</span>
                      <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full text-xs">
                        FREE
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Payment Mode</span>
                      <span className="text-slate-700 font-semibold text-xs">Cash on Delivery</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-dashed border-slate-200">
                    <div className="flex justify-between items-center rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/70 px-3.5 py-3">
                      <span className="text-sm font-bold text-slate-800">Total Payable</span>
                      <span className="text-xl font-black text-[#004B93]">
                        ₹{cartTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <PlaceOrderAction
                    onPlaceOrder={handlePlaceOrder}
                    onClearCart={handleClearCart}
                    isPlacingOrder={isPlacingOrder}
                    label="PLACE ORDER (COD)"
                  />
                </div>
              ) : (
                <div className="py-10 flex flex-col items-center justify-center text-center">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center mb-4 animate-item-float">
                    <ShoppingCart className="h-9 w-9 text-blue-500" />
                  </div>
                  <p className="text-base font-extrabold text-slate-900">Your cart is empty!</p>
                  <p className="text-xs text-slate-500 mt-1.5 max-w-[220px]">
                    Select quantities on the left and click Add to Cart to build your wholesale order.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
