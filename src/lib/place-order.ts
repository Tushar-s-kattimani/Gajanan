import { collection, doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase/config';

export interface PlaceOrderCartItem {
  id: string;
  name: string;
  size: string;
  quantity: number;
  rate: number;
  stock?: number;
}

export interface PlaceOrderUser {
  uid: string;
  email: string | null;
}

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; code: 'not-logged-in' | 'incomplete-profile' | 'empty-cart' | 'error'; message: string };

/**
 * Validates the shop user's profile and atomically verifies stock, decrements inventory,
 * and creates a Cash-on-Delivery order document in Firestore.
 */
export async function placeShopOrder(
  user: PlaceOrderUser | null,
  cart: PlaceOrderCartItem[]
): Promise<PlaceOrderResult> {
  if (!user) {
    return { ok: false, code: 'not-logged-in', message: 'You must be logged in to place an order.' };
  }

  if (!cart.length) {
    return { ok: false, code: 'empty-cart', message: 'Your cart is empty.' };
  }

  try {
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (!userDoc.exists()) {
      return { ok: false, code: 'error', message: 'User data not found.' };
    }
    const userData = userDoc.data();
    if (!userData.profileName || !userData.phoneNumber || !userData.shopName || !userData.location) {
      return {
        ok: false,
        code: 'incomplete-profile',
        message: 'Please complete your profile information in the Profile section before placing an order.',
      };
    }
  } catch (error: any) {
    return {
      ok: false,
      code: 'error',
      message: `Could not verify user profile: ${error.message}`,
    };
  }

  const newOrderRef = doc(collection(db, 'orders'));
  const orderPayload = {
    shopId: user.uid,
    shopEmail: user.email,
    items: cart.map((item) => ({
      id: item.id,
      name: item.name,
      size: item.size,
      quantity: item.quantity,
      rate: item.rate,
    })),
    status: 'Pending',
    createdAt: serverTimestamp(),
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'Pending',
  };

  try {
    await runTransaction(db, async (transaction) => {
      const updates: { ref: ReturnType<typeof doc>; nextStock: number }[] = [];

      for (const item of cart) {
        const productRef = doc(db, 'products', item.id);
        const productSnap = await transaction.get(productRef);
        const currentStock = productSnap.data()?.stock ?? 0;
        if (!productSnap.exists() || currentStock < item.quantity) {
          throw new Error(`Insufficient stock for ${item.name}. Only ${currentStock} left.`);
        }
        updates.push({ ref: productRef, nextStock: currentStock - item.quantity });
      }

      for (const u of updates) {
        transaction.update(u.ref, { stock: u.nextStock });
      }

      transaction.set(newOrderRef, orderPayload);
    });

    return { ok: true, orderId: newOrderRef.id };
  } catch (error: any) {
    return {
      ok: false,
      code: 'error',
      message: error?.message || 'Failed to place order.',
    };
  }
}
