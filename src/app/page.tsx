'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminDashboard } from '@/components/admin-dashboard';
import { ShopDashboard } from '@/components/shop-dashboard';
import { Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { doc, onSnapshot, collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { getCleanImageUrl } from '@/lib/utils';

const SPLASH_BUBBLES = [
  { left: '10%', size: 'w-3 h-3', delay: '0s', duration: '5.5s' },
  { left: '22%', size: 'w-5 h-5', delay: '1.2s', duration: '6.8s' },
  { left: '36%', size: 'w-2.5 h-2.5', delay: '0.6s', duration: '4.9s' },
  { left: '54%', size: 'w-4 h-4', delay: '2.1s', duration: '6.2s' },
  { left: '70%', size: 'w-3.5 h-3.5', delay: '0.9s', duration: '5.8s' },
  { left: '84%', size: 'w-6 h-6', delay: '1.7s', duration: '7.1s' },
  { left: '92%', size: 'w-2.5 h-2.5', delay: '0.3s', duration: '5.2s' },
];

export default function Home() {
  const { user, loading, role, status } = useUser();
  const router = useRouter();
  const [showSplash, setShowSplash] = useState(true);

  const [shopUser, setShopUser] = useState<any>(null);
  const [adSettings, setAdSettings] = useState<any>(null);
  const [productAd, setProductAd] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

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

  useEffect(() => {
    const fetchProductAd = async () => {
      try {
        const q = query(collection(db, 'products'), where('isAd', '==', true), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          setProductAd(querySnapshot.docs[0].data());
        }
      } catch (error) {
        console.error("Error fetching product ad:", error);
      }
    };
    fetchProductAd();
  }, []);

  useEffect(() => {
    if (user && role && status !== 'pending') {
      const timer = setTimeout(() => {
        setShowSplash(false);
      }, 3500);
      return () => clearTimeout(timer);
    } else if (status === 'pending' || (!loading && !user)) {
      setShowSplash(false);
    }
  }, [user, role, status, loading]);

  const effectiveAdSettings = shopUser?.customAd?.isCustom
    ? { isActive: true, ...shopUser.customAd }
    : adSettings;

  const showSeparateAd = effectiveAdSettings?.isActive && effectiveAdSettings?.type === 'image' && effectiveAdSettings?.imageUrl;
  const showProductAd = !showSeparateAd && productAd;

  if (loading || !role) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="flex flex-col items-center gap-4 animate-card-enter">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg border border-blue-100">
            <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
          </div>
          <p className="text-base font-medium text-slate-700 tracking-tight">Authenticating and fetching role...</p>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
        <div className="flex flex-col items-center gap-6 text-center max-w-md bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl border border-white animate-card-enter">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-amber-600 shadow-inner">
            <Loader2 className="h-10 w-10 animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Account Pending Approval</h2>
          <p className="text-muted-foreground leading-relaxed">
            Your account has been created and is waiting for administrator approval. Once approved, you will automatically be granted access.
          </p>
        </div>
      </div>
    );
  }

  if (showSplash && user) {
    const displayName =
      shopUser?.profileName ||
      shopUser?.shopName ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'Welcome';

    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-gradient-to-br from-[#04122e] via-[#0b3582] to-[#1d4ed8] animate-gradient-shift text-white animate-in fade-in duration-500 z-50 fixed inset-0 overflow-hidden">
        {/* Ambient glowing orbs */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl animate-orb-drift" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl animate-orb-drift" />

        {/* Rising soda bubbles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {SPLASH_BUBBLES.map((b, i) => (
            <span
              key={i}
              style={{ left: b.left, animationDelay: b.delay, animationDuration: b.duration }}
              className={`absolute bottom-0 ${b.size} rounded-full bg-white/25 backdrop-blur-sm animate-bubble-rise`}
            />
          ))}
        </div>

        <div className="relative z-10 text-center space-y-6 px-4 w-full max-w-lg animate-in slide-in-from-bottom-8 duration-700">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/15 p-1.5 backdrop-blur-md border border-white/30 shadow-2xl animate-item-float">
            <img src="/pepsi.webp" alt="Pepsi Logo" className="h-full w-full rounded-full object-cover" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-sky-200 border border-white/15 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Gajanan Enterprises • Ghataprabha
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight drop-shadow-lg">
              Hi, {displayName}! <span className="animate-wave">👋</span>
            </h1>
            <p className="text-base sm:text-lg font-medium text-blue-100/90">
              Getting your dashboard ready...
            </p>
          </div>

          {showSeparateAd ? (
            <div className="mt-6 bg-white/10 backdrop-blur-xl rounded-3xl p-5 border border-white/20 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-60 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-sky-200 mb-3 text-left">
                {effectiveAdSettings.title || 'Promoted for You'}
              </div>
              <div className="aspect-[16/9] rounded-2xl flex items-center justify-center overflow-hidden relative mb-4 border border-white/15 bg-white/5">
                <img
                  src={getCleanImageUrl(effectiveAdSettings.imageUrl)}
                  alt={effectiveAdSettings.title || 'Advertisement'}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              {effectiveAdSettings.message && (
                <p className="text-sm text-left opacity-90 leading-relaxed font-medium">
                  {effectiveAdSettings.message}
                </p>
              )}
            </div>
          ) : showProductAd ? (
            <div className="mt-6 bg-white/10 backdrop-blur-xl rounded-3xl p-5 border border-white/20 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-60 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-sky-200 mb-3 text-left">
                Featured Product
              </div>
              <div className="aspect-[16/9] rounded-2xl flex items-center justify-center overflow-hidden relative mb-4 border border-white/15 bg-white/5 p-4">
                <img
                  src={getCleanImageUrl(productAd.imageUrl)}
                  alt={productAd.name || 'Featured Product'}
                  className="max-w-full max-h-full object-contain drop-shadow-xl animate-item-float"
                />
              </div>
              <div className="text-left flex items-baseline justify-between gap-2">
                <h3 className="text-xl font-bold text-white line-clamp-1">{productAd.name}</h3>
                <p className="text-lg font-bold text-sky-200 shrink-0">
                  ₹{Number((productAd.offerExpiry && productAd.offerExpiry > Date.now() ? productAd.offerRate : productAd.rate) || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          ) : null}

          <div className="pt-2 flex flex-col items-center gap-3">
            <button
              onClick={() => setShowSplash(false)}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 px-5 py-2 text-sm font-semibold text-white border border-white/25 backdrop-blur-md transition-all hover:scale-105 active:scale-95"
            >
              <span>Enter Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'admin') {
    return <AdminDashboard />;
  }

  if (role === 'shop') {
    return <ShopDashboard />;
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg text-gray-700 dark:text-gray-300">Verifying user role...</p>
      </div>
    </div>
  );
}
