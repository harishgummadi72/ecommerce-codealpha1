import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  PRODUCTS as SHOWCASE_FALLBACK_PRODUCTS,
  STORE_CATEGORIES,
  type Product,
  type ProductCategory,
} from './data/products';
import {
  addToCart,
  calculateCartTotals,
  filterAndSortProducts,
  removeFromCart,
  updateCartQuantity,
  type CartItem,
  type DealFilter,
  type SortOption,
} from './utils/catalog';
import {
  auth,
  authFetch,
  logOut,
  registerWithEmail,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithGoogle,
  type AppUser,
} from './lib/firebase';
import { Header, type AccountSectionTab } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { TopProductScroller } from './components/TopProductScroller';
import { ProductCard } from './components/ProductCard';
import { StudioFeatureCard } from './components/StudioFeatureCard';
import { CraftSection } from './components/CraftSection';
import { Footer } from './components/Footer';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AccountModal } from './components/AccountModal';
import { EmailReceiptModal } from './components/EmailReceiptModal';
import { LampAuthScreen } from './components/LampAuthScreen';
import { OpeningShowcase } from './components/OpeningShowcase';
import { DealsStrip } from './components/DealsStrip';
import { CollectionsGrid } from './components/CollectionsGrid';
import { LegalModal } from './components/LegalModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { shouldSkipIntro } from './utils/showcase';
import {
  COOKIE_CONSENT_KEY,
  createCookieConsent,
  parseCookieConsent,
  type CookieConsentPreferences,
  type LegalTabId,
} from './utils/compliance';
import type { OrderRecord, SavedAddress } from './types/orders';

const CART_STORAGE_KEY = 'forma_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item?.productId === 'string' &&
        typeof item?.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [dealFilter, setDealFilter] = useState<DealFilter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('featured');
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);

  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [buyNowItems, setBuyNowItems] = useState<CartItem[] | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [lampAuthOpen, setLampAuthOpen] = useState(false);
  const [lampAuthMode, setLampAuthMode] = useState<'signin' | 'register'>('signin');
  const [accountInitialTab, setAccountInitialTab] =
    useState<AccountSectionTab>('orders');
  const [trackOrderId, setTrackOrderId] = useState<number | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [emailReceiptOrder, setEmailReceiptOrder] = useState<OrderRecord | null>(null);
  const [emailReceiptNote, setEmailReceiptNote] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(() =>
    typeof window !== 'undefined' ? !shouldSkipIntro(window.location.search) : true
  );
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTabId>('privacy');
  const [cookieConsent, setCookieConsent] =
    useState<CookieConsentPreferences | null>(() => {
      if (typeof window === 'undefined') return null;
      try {
        return parseCookieConsent(window.localStorage.getItem(COOKIE_CONSENT_KEY));
      } catch {
        return null;
      }
    });
  const [cookieBannerOpen, setCookieBannerOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return !parseCookieConsent(window.localStorage.getItem(COOKIE_CONSENT_KEY));
    } catch {
      return true;
    }
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const addedTimerRef = useRef<number | null>(null);

  const fetchCatalog = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const response = await fetch('/api/products');
      const payload = (await response.json()) as {
        products?: Product[];
        error?: string;
      };
      if (!response.ok || !Array.isArray(payload.products)) {
        throw new Error(
          payload.error || 'Could not load the catalog right now.'
        );
      }
      setProducts(payload.products);
    } catch (error: unknown) {
      setProductsError(
        error instanceof Error
          ? error.message
          : 'Could not load the catalog right now.'
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
          provider: 'google',
        });
        void authFetch('/api/auth/me')
          .then(async (res) => {
            if (!res.ok) return;
            const data = (await res.json()) as { user?: AppUser };
            if (data.user) {
              setUser(data.user);
            }
          })
          .catch(() => {
            // Account sync retries automatically on protected requests
          });
      } else {
        setUser((current) => (current?.provider === 'password' ? current : null));
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      return;
    }
    void authFetch('/api/addresses')
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { addresses?: SavedAddress[] };
        if (Array.isArray(data.addresses)) {
          setSavedAddresses(data.addresses);
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const visibleProducts = useMemo(
    () => filterAndSortProducts(products, { category, query, sort, dealFilter }),
    [products, category, query, sort, dealFilter]
  );

  const cartTotals = useMemo(
    () => calculateCartTotals(cart, products),
    [cart, products]
  );

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenSearch = () => {
    scrollToSection('collection');
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 280);
  };

  const handleQuickAdd = (product: Product, quantity = 1) => {
    setCart((current) => addToCart(current, product, quantity));
    setRecentlyAddedId(product.id);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedId(null);
    }, 1500);
  };

  const handleBuyNow = (product: Product, quantity = 1) => {
    if (product.stock <= 0) return;
    setBuyNowItems([
      { productId: product.id, quantity: Math.min(quantity, product.stock) },
    ]);
    setCartOpen(false);
    setSelectedProduct(null);
    setCheckoutOpen(true);
  };

  const handleResetFilters = () => {
    setCategory('All');
    setDealFilter('all');
    setQuery('');
    setSort('featured');
  };

  const handleSignIn = async (rememberMe = true) => {
    const signedIn = await signInWithGoogle(rememberMe);
    setUser(signedIn);
  };

  const handleEmailSignIn = async (
    email: string,
    password: string,
    rememberMe = true
  ) => {
    const signedIn = await signInWithEmail(email, password, rememberMe);
    setUser(signedIn);
  };

  const handleEmailRegister = async (
    name: string,
    email: string,
    password: string,
    rememberMe = true,
    consents?: {
      ageConfirmed: boolean;
      privacyAccepted: boolean;
      marketingOptIn?: boolean;
    }
  ) => {
    const created = await registerWithEmail(
      name,
      email,
      password,
      rememberMe,
      consents
    );
    setUser(created);
  };

  const handleOpenLegal = (nextTab: LegalTabId) => {
    setLegalTab(nextTab);
    setLegalOpen(true);
  };

  const handleSaveCookieConsent = (preferencesEnabled: boolean) => {
    const saved = createCookieConsent(preferencesEnabled);
    setCookieConsent(saved);
    setCookieBannerOpen(false);
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handlePasswordReset = async (email: string) => {
    await resetPasswordWithEmail(email);
  };

  const handleSignOut = async () => {
    setAccountOpen(false);
    setCartOpen(false);
    setCheckoutOpen(false);
    setSelectedProduct(null);
    setUser(null);
    setShowIntro(
      typeof window !== 'undefined' ? !shouldSkipIntro(window.location.search) : true
    );
    await logOut();
  };

  const handleOpenAccount = (
    tab: AccountSectionTab = 'orders',
    nextTrackOrderId: number | null = null
  ) => {
    if (!user) {
      setLampAuthMode('signin');
      setLampAuthOpen(true);
      return;
    }
    if (nextTrackOrderId) {
      setTrackOrderId(nextTrackOrderId);
    }
    setAccountInitialTab(tab);
    setAccountOpen(true);
  };

  const showFeatureCard =
    category === 'All' &&
    dealFilter === 'all' &&
    query.trim() === '' &&
    visibleProducts.length === 5;

  const SIGNATURE_INTRO_IDS = [
    'reference-monitors-m2',
    's1-open-back-headphones',
    'mono-belt-turntable',
    'solis-task-lamp',
    'atelier-desk-valet',
    'sony-wh1000xm5',
    'forma-bronze-iem-earphones',
  ];
  const showcaseProducts =
    products.length > 0
      ? (() => {
          const byId = new Map(products.map((p) => [p.id, p]));
          const curated = SIGNATURE_INTRO_IDS.map((id) => byId.get(id)).filter(
            (p): p is Product => Boolean(p)
          );
          if (curated.length >= 5) return curated;
          const featured = products.filter((p) => p.featured).slice(0, 7);
          return featured.length > 0 ? featured : products.slice(0, 7);
        })()
      : SHOWCASE_FALLBACK_PRODUCTS;

  if (!authReady) {
    return (
      <div
        className="flex min-h-screen w-full items-center justify-center bg-[#040509] text-zinc-200"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-4">
          <span className="font-serif text-3xl font-medium tracking-[-0.02em] text-white">
            Forma
          </span>
          <span
            className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-[#F59E0B]"
            aria-hidden="true"
          />
          <span className="text-xs tracking-[0.06em] text-zinc-400">
            Checking your session…
          </span>
        </div>
      </div>
    );
  }

  // Strict Priority Gate: never render storefront or opening showcase until signed in.
  if (!user) {
    return (
      <>
        <LampAuthScreen
          open={true}
          gateMode={true}
          initialAuthMode="register"
          onOpenLegal={handleOpenLegal}
          onGoogleSignIn={handleSignIn}
          onEmailSignIn={handleEmailSignIn}
          onEmailRegister={handleEmailRegister}
          onPasswordReset={handlePasswordReset}
        />
        <LegalModal
          open={legalOpen}
          activeTab={legalTab}
          onTabChange={setLegalTab}
          onClose={() => setLegalOpen(false)}
          onOpenCookieSettings={() => setCookieBannerOpen(true)}
          isSignedIn={false}
        />
        <CookieConsentBanner
          open={cookieBannerOpen}
          currentConsent={cookieConsent}
          onSaveConsent={handleSaveCookieConsent}
          onOpenPolicy={handleOpenLegal}
          onClose={cookieConsent ? () => setCookieBannerOpen(false) : undefined}
        />
      </>
    );
  }

  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const deliverySummary = defaultAddress
    ? `Deliver to ${defaultAddress.fullName.split(/\s+/)[0]}, ${defaultAddress.city}`
    : undefined;

  return (
    <div id="top" className="min-h-screen bg-[#4A0E1B] text-[#FBF6EE]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-[#FBF6EE] focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[#3B0A15] focus:shadow-xl"
      >
        Skip to main content
      </a>

      <Header
        cartCount={cartTotals.itemCount}
        isSignedIn={Boolean(user)}
        accountLabel={
          user?.displayName?.trim()
            ? user.displayName.trim().split(/\s+/)[0]
            : user
            ? 'Account'
            : undefined
        }
        deliverySummary={deliverySummary}
        onSelectCategory={setCategory}
        onOpenSearch={handleOpenSearch}
        onOpenCart={() => setCartOpen(true)}
        onOpenAccount={(tab) => handleOpenAccount(tab ?? 'orders')}
        onScrollTo={scrollToSection}
      />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {!loadingProducts && !productsError && products.length > 0 ? (
          <TopProductScroller
            products={products}
            onOpenProduct={setSelectedProduct}
            onBuyNow={(p) => handleBuyNow(p, 1)}
            onFilterUnder1500={() => {
              setCategory('All');
              setDealFilter('under1500');
              setSort('price-asc');
              scrollToSection('collection');
            }}
            onFilterDeals={() => {
              setCategory('All');
              setDealFilter('discount20');
              setSort('discount-desc');
              scrollToSection('collection');
            }}
          />
        ) : null}

        <HeroSection
          onExploreCollection={() => scrollToSection('collection')}
          onExploreCraft={() => scrollToSection('craft')}
        />

        {!loadingProducts && !productsError && products.length > 0 ? (
          <>
            <DealsStrip
              products={products}
              recentlyAddedId={recentlyAddedId}
              onOpenProduct={setSelectedProduct}
              onQuickAdd={(p) => handleQuickAdd(p, 1)}
              onBuyNow={(p) => handleBuyNow(p, 1)}
              onViewAllDeals={() => {
                setCategory('All');
                setDealFilter('discount20');
                setSort('discount-desc');
                scrollToSection('collection');
              }}
            />

            <CollectionsGrid
              products={products}
              activeCategory={category}
              onSelectCollection={(nextCat) => {
                setCategory(nextCat);
                setDealFilter('all');
                scrollToSection('collection');
              }}
            />
          </>
        ) : null}

        {/* Featured Collection & Filterable Catalog */}
        <section
          id="collection"
          aria-labelledby="collection-heading"
          className="scroll-mt-20 mx-auto max-w-7xl px-5 pb-20 pt-4 sm:px-8 sm:pb-24 lg:px-10 lg:pb-28"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#FBF6EE]/15 pb-8 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-[0.06em] text-[#E8C9B5]">
                Curated Storefront
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2
                  id="collection-heading"
                  className="font-serif text-[clamp(1.9rem,3vw,2.6rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[#FBF6EE]"
                >
                  The collection
                </h2>
                {!loadingProducts && !productsError ? (
                  <span className="text-sm tabular-nums text-[#E5D2C7]">
                    {visibleProducts.length}{' '}
                    {visibleProducts.length === 1 ? 'object' : 'objects'}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-64">
                <label htmlFor="catalog-search" className="sr-only">
                  Search products
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#E5D2C7]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="catalog-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search objects, materials…"
                  className="h-11 w-full rounded-full border border-[#FBF6EE]/25 bg-[#3B0A15] pl-10 pr-9 text-sm text-[#FBF6EE] placeholder:text-[#D5BEB2] focus:border-[#FBF6EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF6EE]/35"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#E5D2C7] hover:bg-[#5E1424] hover:text-[#FBF6EE]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="relative sm:w-48">
                <label htmlFor="catalog-sort" className="sr-only">
                  Sort products
                </label>
                <SlidersHorizontal
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#E5D2C7]"
                  aria-hidden="true"
                />
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortOption)}
                  className="h-11 w-full cursor-pointer appearance-none rounded-full border border-[#FBF6EE]/25 bg-[#3B0A15] pl-10 pr-8 text-sm text-[#FBF6EE] focus:border-[#FBF6EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF6EE]/35"
                >
                  <option value="featured" className="bg-[#3B0A15] text-[#FBF6EE]">Featured order</option>
                  <option value="discount-desc" className="bg-[#3B0A15] text-[#FBF6EE]">Biggest discount</option>
                  <option value="top-rated" className="bg-[#3B0A15] text-[#FBF6EE]">Top rated</option>
                  <option value="price-asc" className="bg-[#3B0A15] text-[#FBF6EE]">Price: low to high</option>
                  <option value="price-desc" className="bg-[#3B0A15] text-[#FBF6EE]">Price: high to low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div
            className="mt-6 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter by category"
          >
            {STORE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`h-10 cursor-pointer rounded-full px-5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF6EE] ${
                    active
                      ? 'bg-[#FBF6EE] text-[#4A0E1B]'
                      : 'border border-[#FBF6EE]/25 bg-[#3B0A15]/60 text-[#FBF6EE] hover:border-[#FBF6EE]/55 hover:bg-[#5E1424]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Quick Offer & Rating Filter Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Filter by offers and ratings">
            {(
              [
                { id: 'all', label: 'All offers' },
                { id: 'under1500', label: 'Under ₹1,500' },
                { id: 'discount20', label: '20%+ off' },
                { id: 'toprated', label: 'Top rated 4.7+' },
                { id: 'instock', label: 'In stock only' },
              ] as Array<{ id: DealFilter; label: string }>
            ).map((chip) => {
              const active = dealFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setDealFilter(chip.id)}
                  aria-pressed={active}
                  className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#E8C9B5] text-[#2B0A11]'
                      : 'border border-[#FBF6EE]/20 bg-transparent text-[#E5D2C7] hover:border-[#E8C9B5]/60 hover:text-[#FBF6EE]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Product Grid, Loading, Error, or Empty State */}
          {loadingProducts ? (
            <div
              className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
              aria-busy="true"
              aria-label="Loading products"
            >
              {[1, 2, 3, 4, 5, 6].map((slot) => (
                <div
                  key={slot}
                  className="overflow-hidden rounded-[20px] bg-[#FDF9F3]/12"
                >
                  <div className="aspect-[4/3] animate-pulse bg-[#FBF6EE]/10" />
                  <div className="space-y-3 p-6">
                    <div className="h-3 w-24 animate-pulse rounded bg-[#FBF6EE]/15" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-[#FBF6EE]/15" />
                    <div className="h-4 w-full animate-pulse rounded bg-[#FBF6EE]/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : productsError ? (
            <div
              role="alert"
              className="mt-10 rounded-[24px] border border-[#FBF6EE]/20 bg-[#3B0A15] px-6 py-16 text-center"
            >
              <h3 className="font-serif text-2xl font-normal text-[#FBF6EE]">
                We could not load the collection
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#E5D2C7]">
                {productsError}
              </p>
              <button
                type="button"
                onClick={() => void fetchCatalog()}
                className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FBF6EE] px-6 text-sm font-medium text-[#4A0E1B] transition-colors hover:bg-[#EFE2D1]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="mt-10 rounded-[24px] border border-[#FBF6EE]/20 bg-[#3B0A15] px-6 py-16 text-center">
              <h3 className="font-serif text-2xl font-normal text-[#FBF6EE]">
                No objects match your search
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#E5D2C7]">
                Try searching for walnut, copper, headphones, or lamp — or clear
                your filters to browse the full catalog.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-6 h-11 cursor-pointer rounded-full bg-[#FBF6EE] px-6 text-sm font-medium text-[#4A0E1B] transition-colors hover:bg-[#EFE2D1]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  justAdded={recentlyAddedId === product.id}
                  onOpenProduct={setSelectedProduct}
                  onQuickAdd={(p) => handleQuickAdd(p, 1)}
                  onBuyNow={(p) => handleBuyNow(p, 1)}
                />
              ))}

              {showFeatureCard ? (
                <StudioFeatureCard
                  onSelectDeskPairing={() => {
                    setCategory('Audio');
                    scrollToSection('collection');
                  }}
                />
              ) : null}
            </div>
          )}
        </section>

        <CraftSection />
      </main>

      <Footer
        onSelectCategory={setCategory}
        onScrollTo={scrollToSection}
        onOpenAccount={() => handleOpenAccount('profile')}
        onReplayIntro={() => setShowIntro(true)}
        onOpenLegal={handleOpenLegal}
        onOpenCookieSettings={() => setCookieBannerOpen(true)}
      />

      {showIntro ? (
        <OpeningShowcase
          products={showcaseProducts}
          onEnterStore={() => setShowIntro(false)}
          onExploreProduct={(product) => {
            setShowIntro(false);
            setSelectedProduct(product);
            window.setTimeout(() => scrollToSection('collection'), 100);
          }}
        />
      ) : null}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleQuickAdd}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={(productId, nextQty, maxStock) =>
          setCart((current) =>
            updateCartQuantity(current, productId, nextQty, maxStock)
          )
        }
        onRemoveItem={(productId) =>
          setCart((current) => removeFromCart(current, productId))
        }
        onCheckout={() => {
          setBuyNowItems(null);
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        user={user}
        cart={buyNowItems ?? cart}
        products={products}
        savedAddresses={savedAddresses}
        isBuyNow={Boolean(buyNowItems)}
        onClose={() => {
          setCheckoutOpen(false);
          setBuyNowItems(null);
        }}
        onSignIn={handleSignIn}
        onOpenLampAuth={() => {
          setLampAuthMode('signin');
          setLampAuthOpen(true);
        }}
        onOpenLegal={handleOpenLegal}
        onAddressesUpdated={setSavedAddresses}
        onOrderCreated={(_order, _note) => {
          if (!buyNowItems) {
            setCart([]);
          }
          setBuyNowItems(null);
          void fetchCatalog();
        }}
        onViewOrders={() => {
          setCheckoutOpen(false);
          setBuyNowItems(null);
          handleOpenAccount('orders');
        }}
        onTrackOrder={(orderId) => {
          setCheckoutOpen(false);
          setBuyNowItems(null);
          handleOpenAccount('track', orderId);
        }}
        onOpenEmailReceipt={(order, note) => {
          setEmailReceiptOrder(order);
          setEmailReceiptNote(note ?? null);
        }}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        authReady={authReady}
        initialTab={accountInitialTab}
        initialTrackOrderId={trackOrderId}
        addresses={savedAddresses}
        onAddressesChange={setSavedAddresses}
        onUserUpdated={setUser}
        onOpenEmailReceipt={(order) => {
          setEmailReceiptOrder(order);
          setEmailReceiptNote(null);
        }}
        onOpenCookieSettings={() => setCookieBannerOpen(true)}
        onOpenLegal={handleOpenLegal}
        onAccountDeleted={handleSignOut}
        onClose={() => setAccountOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <EmailReceiptModal
        order={emailReceiptOrder}
        emailNote={emailReceiptNote}
        onClose={() => setEmailReceiptOrder(null)}
        onOrderUpdated={(updated) => setEmailReceiptOrder(updated)}
        onManagePreferences={() => handleOpenAccount('profile')}
      />

      <LampAuthScreen
        open={lampAuthOpen}
        gateMode={false}
        initialAuthMode={lampAuthMode}
        onClose={() => setLampAuthOpen(false)}
        onOpenLegal={handleOpenLegal}
        onGoogleSignIn={handleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailRegister={handleEmailRegister}
        onPasswordReset={handlePasswordReset}
      />

      <LegalModal
        open={legalOpen}
        activeTab={legalTab}
        onTabChange={setLegalTab}
        onClose={() => setLegalOpen(false)}
        onOpenCookieSettings={() => setCookieBannerOpen(true)}
        onOpenDataControls={() => handleOpenAccount('profile')}
        isSignedIn={Boolean(user)}
      />

      <CookieConsentBanner
        open={cookieBannerOpen}
        currentConsent={cookieConsent}
        onSaveConsent={handleSaveCookieConsent}
        onOpenPolicy={handleOpenLegal}
        onClose={cookieConsent ? () => setCookieBannerOpen(false) : undefined}
      />
    </div>
  );
}
