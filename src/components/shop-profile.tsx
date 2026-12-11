'use client';

import { useUser } from '@/firebase';
import { collection, doc, getDoc, getDocs, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Store, User, Phone, MapPin, CheckCircle2, Sparkles, Save } from 'lucide-react';

const profileSchema = z.object({
  profileName: z.string().min(1, 'Profile name is required'),
  phoneNumber: z.string().min(1, 'Phone number is required').max(10, 'Phone number cannot exceed 10 digits'),
  shopName: z.string().min(1, 'Shop name is required'),
  location: z.string().min(1, 'Location is required'),
  imageUrl: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ShopProfile() {
  const { user } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      profileName: '',
      phoneNumber: '',
      shopName: '',
      location: '',
      imageUrl: '',
    },
  });

  const watchedValues = watch();

  const completionPercent = useMemo(() => {
    const fields = [
      watchedValues.shopName,
      watchedValues.profileName,
      watchedValues.phoneNumber,
      watchedValues.location,
    ];
    const filled = fields.filter((v) => v && String(v).trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }, [watchedValues.shopName, watchedValues.profileName, watchedValues.phoneNumber, watchedValues.location]);

  useEffect(() => {
    if (user) {
      const fetchUserData = async () => {
        setLoading(true);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          reset({
            profileName: data.profileName || '',
            phoneNumber: data.phoneNumber || '',
            shopName: data.shopName || '',
            location: data.location || '',
            imageUrl: data.imageUrl || '',
          });
        }
        setLoading(false);
      };
      fetchUserData();
    }
  }, [user, reset]);

  useEffect(() => {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('role', '==', 'admin'));

    const fetchAndListen = async () => {
      try {
        const snapshot = await getDocs(q);
        let foundLocations: string[] = [];
        if (!snapshot.empty) {
          for (const d of snapshot.docs) {
            const adminData = d.data();
            if (adminData.locations && Array.isArray(adminData.locations) && adminData.locations.length > 0) {
              foundLocations = adminData.locations;
              break;
            }
          }
        }
        setLocationOptions(foundLocations);
        setLoadingLocations(false);
      } catch (error) {
        console.error('Error fetching initial locations:', error);
        setLoadingLocations(false);
      }
    };

    fetchAndListen();

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        let foundLocations: string[] = [];
        if (!querySnapshot.empty) {
          for (const d of querySnapshot.docs) {
            const adminData = d.data();
            if (adminData.locations && Array.isArray(adminData.locations) && adminData.locations.length > 0) {
              foundLocations = adminData.locations;
              break;
            }
          }
        }
        setLocationOptions(foundLocations);
        setLoadingLocations(false);
      },
      (error) => {
        console.error('Error listening to locations:', error);
        setLoadingLocations(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const onSubmit = async (data: ProfileFormValues) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'You are not logged in.' });
      return;
    }
    setIsSubmitting(true);

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { ...data });

      toast({ title: 'Profile Updated', description: 'Your shop details have been saved successfully.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  const initials = (watchedValues.shopName || watchedValues.profileName || user?.email || 'S')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Shop Identity Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#05183b] via-[#0b398d] to-[#1e56d9] animate-gradient-shift text-white p-6 shadow-xl animate-card-enter">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-2xl font-black tracking-tight shadow-lg">
              {initials}
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                <Sparkles className="h-3 w-3 text-amber-300" />
                Verified Retail Partner
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
                {watchedValues.shopName || 'Your Shop Name'}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">{user?.email}</p>
            </div>
          </div>

          <div className="sm:w-52 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-sky-100">Profile Completeness</span>
              <span className={completionPercent === 100 ? 'text-emerald-300' : 'text-amber-300'}>
                {completionPercent}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  completionPercent === 100 ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${completionPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-blue-100/80 mt-1.5 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              {completionPercent === 100 ? 'Ready for instant checkout' : 'Complete all fields to order'}
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <Card className="border-slate-200/90 bg-white/95 backdrop-blur-md rounded-2xl shadow-sm animate-card-enter overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-white px-6 py-5">
          <CardTitle className="text-xl font-extrabold text-slate-900">Manage Your Shop Profile</CardTitle>
          <p className="text-sm text-slate-500">
            Keep your shop name, contact person, phone, and delivery location up to date.
          </p>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="shopName" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Shop Name
                </Label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="shopName"
                    {...register('shopName')}
                    className="pl-9 h-11 rounded-xl border-slate-200 focus-visible:ring-blue-500/30 focus-visible:border-blue-500"
                  />
                </div>
                {errors.shopName && <p className="text-xs font-medium text-rose-500">{errors.shopName.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="profileName" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Contact Person Name
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="profileName"
                    {...register('profileName')}
                    className="pl-9 h-11 rounded-xl border-slate-200 focus-visible:ring-blue-500/30 focus-visible:border-blue-500"
                  />
                </div>
                {errors.profileName && (
                  <p className="text-xs font-medium text-rose-500">{errors.profileName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Phone Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="phoneNumber"
                    {...register('phoneNumber')}
                    className="pl-9 h-11 rounded-xl border-slate-200 focus-visible:ring-blue-500/30 focus-visible:border-blue-500"
                  />
                </div>
                {errors.phoneNumber && (
                  <p className="text-xs font-medium text-rose-500">{errors.phoneNumber.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Shop Location / Route
                </Label>
                {loadingLocations ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground h-11 px-3 rounded-xl border border-slate-200 bg-slate-50">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    <span>Loading locations...</span>
                  </div>
                ) : (
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    <select
                      id="location"
                      {...register('location')}
                      className="flex h-11 w-full rounded-xl border border-slate-200 bg-background pl-9 pr-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select a location</option>
                      {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {errors.location && <p className="text-xs font-medium text-rose-500">{errors.location.message}</p>}
              </div>
            </div>
          </CardContent>

          <CardFooter className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 flex justify-end">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="shimmer-sweep-btn rounded-xl h-11 px-6 bg-gradient-to-r from-[#004B93] to-blue-600 hover:from-[#003a75] hover:to-blue-700 text-white font-bold shadow-md shadow-blue-600/20"
            >
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Update Profile
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
