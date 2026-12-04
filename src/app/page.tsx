'use client';

import { useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminDashboard } from '@/components/admin-dashboard';
import { ShopDashboard } from '@/components/shop-dashboard';
import { Loader2, Sparkles } from 'lucide-react';
import { doc, onSnapshot, collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/config';

function getCleanImageUrl(url: string | undefined): string {
  if (!url) return '';
  let clean = url.trim();
  
  if (clean.startsWith('public/')) {
    clean = clean.replace('public/', '/');
  }
  
  const pathMatch = clean.match(/^[a-zA-Z]:\\.*public\\(.*)$/);
  if (pathMatch) {
    clean = '/' + pathMatch[1].replace(/\\/g, '/');
  } else {
    const forwardSlashMatch = clean.match(/^[a-zA-Z]:\/.*public\/(.*)$/);
    if (forwardSlashMatch) {
      clean = '/' + forwardSlashMatch[1];
    }
  }
  
  if (clean && !clean.startsWith('/') && !clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('data:')) {
    clean = '/' + clean;
  }
  
  return clean;
}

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
      }, 3500); // Shows for 3.5 seconds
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
      <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg text-gray-700 dark:text-gray-300">Authenticating and fetching role...</p>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
        <div className="flex flex-col items-center gap-6 text-center max-w-md bg-white dark:bg-gray-800 p-8 rounded-xl shadow-xl">
           <div className="flex h-20 w-20 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
             <Loader2 className="h-10 w-10 animate-spin" />
           </div>
           <h2 className="text-2xl font-bold">Account Pending Approval</h2>
           <p className="text-muted-foreground">Your account has been created and is waiting for administrator approval. Once approved, you will automatically be granted access.</p>
        </div>
      </div>
    );
  }

  if (showSplash && user) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-gradient-to-br from-blue-700 to-blue-900 text-white animate-in fade-in duration-500 z-50 fixed inset-0">
        <div className="text-center space-y-6 px-4 w-full max-w-lg animate-in slide-in-from-bottom-8 duration-700">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight drop-shadow-lg">
            Hi, {shopUser?.profileName || shopUser?.shopName || user.displayName || user.email?.split('@')[0] || 'Welcome'}! <span className="animate-wave">👋</span>
          </h1>
          <p className="text-xl font-medium opacity-90 pb-4">
            Getting your dashboard ready...
          </p>
          
          {showSeparateAd ? (
            <div className="mt-8 bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3 text-left">
                {effectiveAdSettings.title || 'Promoted for You'}
              </div>
              <div className="aspect-[16/9] rounded-2xl flex items-center justify-center overflow-hidden relative mb-5 border border-white/10 bg-white/5">
                <img 
                  src={getCleanImageUrl(effectiveAdSettings.imageUrl)} 
                  alt={effectiveAdSettings.title || 'Advertisement'} 
                  className="w-full h-full object-cover"
                />
              </div>
              {effectiveAdSettings.message && (
                <p className="text-sm text-left opacity-90 leading-relaxed font-medium">
                  {effectiveAdSettings.message}
                </p>
              )}
            </div>
          ) : showProductAd ? (
            <div className="mt-8 bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3 text-left">
                Featured Product
              </div>
              <div className="aspect-[16/9] rounded-2xl flex items-center justify-center overflow-hidden relative mb-5 border border-white/10 bg-white/5 p-4">
                <img 
                  src={getCleanImageUrl(productAd.imageUrl)} 
                  alt={productAd.name || 'Featured Product'} 
                  className="max-w-full max-h-full object-contain drop-shadow-xl"
                />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-bold text-white mb-1 line-clamp-1">{productAd.name}</h3>
                <p className="text-lg font-semibold text-blue-200">
                  ₹{Number((productAd.offerExpiry && productAd.offerExpiry > Date.now() ? productAd.offerRate : productAd.rate) || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          ) : null}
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

  // This is a fallback that should ideally not be reached if roles are assigned correctly
  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-100 dark:bg-gray-900">
       <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg text-gray-700 dark:text-gray-300">Verifying user role...</p>
        </div>
    </div>
  );
}
