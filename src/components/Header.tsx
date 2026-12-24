import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { ProductCategory } from '../data/products';

export type AccountSectionTab = 'orders' | 'addresses' | 'track' | 'profile';

interface HeaderProps {
  cartCount: number;
  isSignedIn?: boolean;
  accountLabel?: string;
  deliverySummary?: string;
  onSelectCategory: (category: 'All' | ProductCategory) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenAccount: (tab?: AccountSectionTab) => void;
  onScrollTo: (sectionId: string) => void;
}

export function Header({
  cartCount,
  isSignedIn = false,
  accountLabel,
  deliverySummary,
  onSelectCategory,
  onOpenSearch,
  onOpenCart,
  onOpenAccount,
  onScrollTo,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [accountMenuOpen]);

  const handleNavCategory = (category: 'All' | ProductCategory) => {
    setMobileMenuOpen(false);
    onSelectCategory(category);
    onScrollTo('collection');
  };

  const handleNavSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    onScrollTo(sectionId);
  };

  const openSection = (tab: AccountSectionTab) => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenAccount(tab);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3D4C6] bg-[#FBF6EE] text-[#4A0E1B]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-5 sm:px-8 lg:px-10">
        {/* Zone 1: Brand wordmark + Deliver To address trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
              setMobileMenuOpen(false);
            }}
            className="font-serif text-[25px] font-medium tracking-[-0.02em] text-[#4A0E1B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6E1426]"
          >
            Forma
          </a>

          <button
            type="button"
            onClick={() => openSection('addresses')}
            className="hidden xl:flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E3D4C6] bg-[#FDF9F3] px-3 py-1.5 text-left transition-colors hover:border-[#4A0E1B]/40"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6E1426]" aria-hidden="true" />
            <span className="max-w-[160px] truncate text-[11px] font-medium text-[#4A0E1B]">
              {deliverySummary || 'Add delivery address'}
            </span>
          </button>
        </div>

        {/* Zone 2: Clean single-line text navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6E4A50]"
        >
          <button
            type="button"
            onClick={() => handleNavSection('deals')}
            className="cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[#4A0E1B] hover:text-[#4A0E1B]"
          >
            Offers
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('collections')}
            className="cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[#4A0E1B] hover:text-[#4A0E1B]"
          >
            Collections
          </button>
          <button
            type="button"
            onClick={() => openSection('orders')}
            className="cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[#4A0E1B] hover:text-[#4A0E1B]"
          >
            Your Orders
          </button>
          <button
            type="button"
            onClick={() => openSection('track')}
            className="cursor-pointer whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[#4A0E1B] hover:text-[#4A0E1B]"
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: Search, Account dropdown & Bag CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search collection"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
          >
            <Search className="h-[18px] w-[18px] stroke-[1.75]" aria-hidden="true" />
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((open) => !open)}
              aria-expanded={accountMenuOpen}
              aria-label={
                isSignedIn
                  ? `Account menu (${accountLabel || 'signed in'})`
                  : 'Account menu'
              }
              className="relative flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#4A0E1B]/20 px-2.5 text-sm font-medium text-[#4A0E1B] whitespace-nowrap shrink-0 transition-colors hover:border-[#4A0E1B]/45 hover:bg-[#F2E8DB] sm:px-3.5"
            >
              <User className="h-[17px] w-[17px] stroke-[1.8]" aria-hidden="true" />
              <span className="hidden sm:inline max-w-[100px] truncate">
                {accountLabel || 'Account'}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 sm:inline opacity-70" aria-hidden="true" />
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                aria-label="Account shortcuts"
                className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#E3D4C6] bg-[#FDF9F3] p-2 text-[#2B0A11] shadow-[0_22px_48px_-14px_rgba(43,10,17,0.35)]"
              >
                <div className="border-b border-[#E3D4C6] px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E4A50]">
                    Your Account
                  </p>
                  <p className="truncate text-sm font-medium text-[#4A0E1B]">
                    {accountLabel || 'Guest'}
                  </p>
                </div>
                <div className="mt-1 space-y-0.5 text-sm">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openSection('orders')}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[#2B0A11] transition-colors hover:bg-[#F2E8DB]"
                  >
                    <Package className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                    <span>Your Orders</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openSection('addresses')}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[#2B0A11] transition-colors hover:bg-[#F2E8DB]"
                  >
                    <MapPin className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                    <span>Your Addresses</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openSection('track')}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[#2B0A11] transition-colors hover:bg-[#F2E8DB]"
                  >
                    <Truck className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                    <span>Track Order</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openSection('profile')}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[#2B0A11] transition-colors hover:bg-[#F2E8DB]"
                  >
                    <User className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
                    <span>Profile &amp; Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#4A0E1B] px-3.5 text-sm font-medium text-[#FBF6EE] whitespace-nowrap shrink-0 transition-colors hover:bg-[#6E1426] sm:px-4"
          >
            <ShoppingBag className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex lg:hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#4A0E1B] transition-colors hover:bg-[#F2E8DB]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E3D4C6] bg-[#FBF6EE] px-5 pb-5 pt-3 lg:hidden"
        >
          <div className="flex flex-col space-y-1 text-base">
            <button
              type="button"
              onClick={() => handleNavSection('deals')}
              className="flex min-h-[44px] cursor-pointer items-center border-b border-[#E3D4C6] text-left text-[#4A0E1B]"
            >
              Offers &amp; Deals
            </button>
            <button
              type="button"
              onClick={() => handleNavCategory('All')}
              className="flex min-h-[44px] cursor-pointer items-center border-b border-[#E3D4C6] text-left text-[#4A0E1B]"
            >
              All Products
            </button>
            <button
              type="button"
              onClick={() => openSection('orders')}
              className="flex min-h-[44px] cursor-pointer items-center gap-2 border-b border-[#E3D4C6] text-left text-[#4A0E1B]"
            >
              <Package className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
              <span>Your Orders</span>
            </button>
            <button
              type="button"
              onClick={() => openSection('addresses')}
              className="flex min-h-[44px] cursor-pointer items-center gap-2 border-b border-[#E3D4C6] text-left text-[#4A0E1B]"
            >
              <MapPin className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
              <span>Your Addresses</span>
            </button>
            <button
              type="button"
              onClick={() => openSection('track')}
              className="flex min-h-[44px] cursor-pointer items-center gap-2 border-b border-[#E3D4C6] text-left text-[#4A0E1B]"
            >
              <Truck className="h-4 w-4 text-[#6E1426]" aria-hidden="true" />
              <span>Track Order</span>
            </button>
            <button
              type="button"
              onClick={() => openSection('profile')}
              className="flex min-h-[44px] cursor-pointer items-center text-left font-medium text-[#7D192D]"
            >
              Profile &amp; Account
            </button>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
