'use client';

import { Button } from '@/components/ui/button';
import { ArrowDown, Loader2, Sparkles, Truck } from 'lucide-react';

interface PlaceOrderActionProps {
  onPlaceOrder: () => void;
  onClearCart: () => void;
  isPlacingOrder: boolean;
  label?: string;
}

/**
 * Animated cart checkout CTA with a bouncing "Click here" arrow prompt
 * pointing directly at the Place Order button.
 */
export function PlaceOrderAction({
  onPlaceOrder,
  onClearCart,
  isPlacingOrder,
  label = 'PLACE ORDER (COD)',
}: PlaceOrderActionProps) {
  return (
    <div className="space-y-2.5 pt-1">
      {!isPlacingOrder && (
        <div className="flex flex-col items-center justify-center animate-click-here-bob select-none pointer-events-none">
          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md shadow-orange-500/30 ring-2 ring-white">
            <Sparkles className="h-3 w-3 text-yellow-200" />
            Click here
          </span>
          <ArrowDown className="h-4 w-4 text-orange-600 stroke-[3] -mt-0.5 drop-shadow-sm" />
        </div>
      )}

      <Button
        onClick={onPlaceOrder}
        disabled={isPlacingOrder}
        className="place-order-cta group w-full h-12 bg-gradient-to-r from-[#fb641b] via-orange-500 to-rose-500 hover:from-[#e05615] hover:via-orange-600 hover:to-rose-600 text-white text-sm sm:text-base font-extrabold rounded-xl transition-transform duration-200 hover:scale-[1.02] active:scale-95 border border-orange-300/40"
      >
        {isPlacingOrder ? (
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        ) : (
          <Truck className="mr-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
        )}
        <span>{isPlacingOrder ? 'Placing Order...' : label}</span>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={onClearCart}
        className="w-full text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
      >
        Clear Cart
      </Button>
    </div>
  );
}
