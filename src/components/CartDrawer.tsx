import { useEffect } from 'react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  type Product,
} from '../data/products';
import {
  calculateCartTotals,
  formatCurrencyExact,
  type CartItem,
} from '../utils/catalog';
import { ImageWithFallback } from './ImageWithFallback';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, nextQuantity: number, maxStock: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  cart,
  products,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals = calculateCartTotals(cart, products);
  const progressPct = Math.min(
    100,
    Math.round((totals.subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2B0A11]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FDF9F3] text-[#2B0A11] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3D4C6] px-6 py-5">
          <div className="flex items-baseline gap-2">
            <h2
              id="cart-drawer-title"
              className="font-serif text-2xl font-normal text-[#4A0E1B]"
            >
              Your bag
            </h2>
            <span className="text-sm tabular-nums text-[#6E4A50]">
              ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E1426]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {totals.itemCount > 0 ? (
          <div className="border-b border-[#E3D4C6] bg-[#F2E8DB]/80 px-6 py-3.5">
            <p className="text-xs text-[#4A0E1B]">
              {totals.qualifiesForFreeShipping ? (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Check className="h-3.5 w-3.5 text-[#6E1426]" aria-hidden="true" />
                  Complimentary insured shipping unlocked
                </span>
              ) : (
                <span>
                  Add{' '}
                  <strong className="font-semibold tabular-nums">
                    {formatCurrencyExact(totals.remainingForFreeShippingCents)}
                  </strong>{' '}
                  more for complimentary shipping
                </span>
              )}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E3D4C6]">
              <div
                className="h-full rounded-full bg-[#4A0E1B] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        ) : null}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F2E8DB] text-[#4A0E1B]/55">
                <ShoppingBag className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-serif text-xl text-[#4A0E1B]">
                Your bag is empty
              </h3>
              <p className="mt-2 max-w-[26ch] text-sm text-[#6E4A50]">
                Explore our audio equipment and desk objects to begin your setup.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 h-11 cursor-pointer rounded-full bg-[#4A0E1B] px-6 text-sm font-medium text-[#FBF6EE] transition-colors hover:bg-[#6E1426]"
              >
                Continue browsing
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E3D4C6]">
              {cart.map((item) => {
                const product = productMap.get(item.productId);
                if (!product) return null;

                return (
                  <li key={item.productId} className="flex gap-4 py-5 first:pt-0">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F2E8DB]">
                      <ImageWithFallback
                        src={product.image}
                        alt={product.imageAlt}
                        fallbackLabel={product.name}
                        className="h-full w-full object-cover sepia-[0.06]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-[16px] leading-snug text-[#4A0E1B]">
                            {product.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#6E4A50]">
                            {product.finish}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name} from bag`}
                          className="cursor-pointer rounded-full p-1.5 text-[#6E4A50] transition-colors hover:bg-[#F2E8DB] hover:text-[#6E1426]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex h-8 items-center gap-1 rounded-full border border-[#D4BFAC] bg-[#FBF6EE] px-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                product.id,
                                item.quantity - 1,
                                product.stock
                              )
                            }
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] hover:bg-[#E3D4C6]"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-[22px] text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= product.stock}
                            onClick={() =>
                              onUpdateQuantity(
                                product.id,
                                item.quantity + 1,
                                product.stock
                              )
                            }
                            aria-label={`Increase quantity of ${product.name}`}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] hover:bg-[#E3D4C6] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold tabular-nums text-[#2B0A11]">
                          {formatCurrencyExact(product.priceCents * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer totals */}
        {totals.itemCount > 0 ? (
          <div className="border-t border-[#E3D4C6] bg-[#FBF6EE] px-6 py-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-[#6E4A50]">
                <dt>Subtotal</dt>
                <dd className="font-medium tabular-nums text-[#2B0A11]">
                  {formatCurrencyExact(totals.subtotalCents)}
                </dd>
              </div>
              <div className="flex justify-between text-[#6E4A50]">
                <dt>Shipping</dt>
                <dd className="font-medium tabular-nums text-[#2B0A11]">
                  {totals.shippingCents === 0
                    ? 'Complimentary'
                    : formatCurrencyExact(totals.shippingCents)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E3D4C6] pt-3 text-base font-semibold text-[#4A0E1B]">
                <dt>Total</dt>
                <dd className="tabular-nums">
                  {formatCurrencyExact(totals.totalCents)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-[#5D3B41]">
              All prices include applicable taxes. No hidden fees.
            </p>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 h-12 w-full cursor-pointer rounded-full bg-[#6E1426] text-sm font-medium text-[#FBF6EE] transition-colors hover:bg-[#4A0E1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1B]"
            >
              Continue to checkout
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
