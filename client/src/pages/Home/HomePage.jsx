import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  HeadphonesIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TruckIcon,
} from '../../assets/icons/Icons';
import heroHeadphones from '../../assets/images/headphones.svg';
import { SectionHeading } from '../../components/common/SectionHeading';
import { ProductGrid } from '../../components/products/ProductGrid';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { MainLayout } from '../../layouts/MainLayout';
import { getCategories } from '../../services/categoryService';
import {
  getRecentlyViewedApi,
  getRecommendationsApi,
} from '../../services/engagementService';
import { getProducts } from '../../services/productService';
import { formatPrice } from '../../utils/formatters';
import { adaptProduct, FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [newestProducts, setNewestProducts] = useState([]);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterFeedback, setNewsletterFeedback] = useState(null);

  const loadHomeCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, featRes, newRes, recRes] = await Promise.all([
        getCategories(),
        getProducts({ featured: 'true', limit: 4 }),
        getProducts({ sort: 'newest', limit: 4 }),
        getRecommendationsApi({ limit: 4 }).catch(() => ({ data: [] })),
      ]);
      setCategories(catRes.data || []);
      setFeaturedProducts((featRes.data || []).map(adaptProduct));
      setNewestProducts((newRes.data || []).map(adaptProduct));
      setRecommendedProducts((recRes.data || []).map(adaptProduct));
    } catch (err) {
      setError(err.message || 'Unable to load storefront catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeCatalog();
  }, [loadHomeCatalog]);

  useEffect(() => {
    if (!isAuthenticated) {
      setRecentlyViewed([]);
      return;
    }
    getRecentlyViewedApi()
      .then((res) => setRecentlyViewed((res.data || []).slice(0, 4).map(adaptProduct)))
      .catch(() => setRecentlyViewed([]));
  }, [isAuthenticated]);

  const heroProduct = featuredProducts[0] || newestProducts[0] || null;

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim());
    if (!isValid) {
      setNewsletterFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    setNewsletterFeedback({
      type: 'success',
      text: 'Subscribed! Watch your inbox for curated drops and early access.',
    });
    setNewsletterEmail('');
  };

  return (
    <MainLayout>
      {/* 1. Hero Section */}
      <section className="border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-6">
            <Badge variant="primary">Curated Collection • 2026</Badge>
            <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
              Minimal tools for focused living.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Precision-crafted audio, ergonomic workspace gear, and everyday essentials designed
              with quiet durability.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/shop">
                <Button size="lg">
                  <span>Shop Collection</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Button>
              </Link>
              {categories[0] && (
                <Link to={`/category/${categories[0].slug}`}>
                  <Button variant="outline" size="lg">
                    Explore {categories[0].name}
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-subtle)] p-6 sm:p-10">
            <img
              src={heroProduct?.image || heroHeadphones}
              alt={heroProduct?.title || 'Featured Storefront Product'}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
              }}
              className="mx-auto aspect-square w-full max-w-sm object-contain"
            />
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-4 text-sm">
              <div className="min-w-0 pr-3">
                <p className="truncate font-semibold text-[var(--text-primary)]">
                  {heroProduct ? heroProduct.title : 'Aurelia Studio Collection'}
                </p>
                <p className="font-mono-num text-xs text-[var(--text-muted)]">
                  {heroProduct ? formatPrice(heroProduct.price) : 'Explore live catalog'}
                </p>
              </div>
              <Link
                to={heroProduct ? `/product/${heroProduct.id}` : '/shop'}
                className="shrink-0 font-semibold text-[var(--color-primary)] hover:underline"
              >
                View →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadHomeCatalog}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* 2. Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Browse"
          title="Shop by Category"
          subtitle="Explore thoughtfully organized essentials across every part of your day."
          actionLabel="View all products"
          actionTo="/shop"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/category/${category.slug}`}
              className="group flex flex-col items-center rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-center transition hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-sm)]"
            >
              <div className="mb-3 aspect-square w-full overflow-hidden rounded-[var(--radius-md)] bg-[var(--bg-subtle)]">
                <img
                  src={category.imageUrl || FALLBACK_PRODUCT_IMAGE}
                  alt={category.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                  }}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{category.name}</h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {category._count?.products ?? 0} items
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Popular Now"
          title="Featured Products"
          actionLabel="Shop all"
          actionTo="/shop?sort=relevance"
        />
        <ProductGrid
          products={featuredProducts}
          loading={loading}
          onQuickView={setQuickViewProduct}
        />
      </section>

      {/* 4. Promotional Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 sm:p-12 md:grid-cols-3">
          <div className="space-y-3 md:col-span-2">
            <Badge variant="primary">Workspace Upgrade</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Build a calmer, faster desk setup.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              Discover CNC aluminum mechanical keyboards, ergonomic seating, and weatherproof
              commuter carry engineered for daily focus.
            </p>
          </div>
          <div className="flex md:justify-end">
            <Link to="/shop">
              <Button size="lg">
                <span>Browse Catalog</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Just Landed"
          title="New Arrivals"
          actionLabel="Browse newest"
          actionTo="/shop?sort=newest"
        />
        <ProductGrid
          products={newestProducts}
          loading={loading}
          onQuickView={setQuickViewProduct}
        />
      </section>

      {/* 5b. Recommended For You */}
      {recommendedProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Picked For You"
            title="Recommended Products"
            actionLabel="View all"
            actionTo="/shop"
          />
          <ProductGrid
            products={recommendedProducts}
            onQuickView={setQuickViewProduct}
          />
        </section>
      )}

      {/* 5c. Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Your History"
            title="Recently Viewed"
            actionLabel="Explore more"
            actionTo="/shop"
          />
          <ProductGrid
            products={recentlyViewed}
            onQuickView={setQuickViewProduct}
          />
        </section>
      )}

      {/* 6. Benefits */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <TruckIcon className="h-5 w-5" />,
              title: 'Free Express Shipping',
              desc: 'Complimentary delivery on all orders above ₹1,999.',
            },
            {
              icon: <ShieldCheckIcon className="h-5 w-5" />,
              title: '2-Year Warranty',
              desc: 'Comprehensive coverage on electronics & workspace gear.',
            },
            {
              icon: <RefreshIcon className="h-5 w-5" />,
              title: '30-Day Returns',
              desc: 'Simple, no-questions-asked pickup and refund policy.',
            },
            {
              icon: <HeadphonesIcon className="h-5 w-5" />,
              title: 'Dedicated Support',
              desc: 'Real product specialists available Mon–Sat, 9 AM – 7 PM.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                {item.icon}
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Newsletter */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-6 py-10 text-center sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Stay in the loop
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Get notified about limited product drops, restocks, and subscriber-only seasonal offers.
          </p>
          <form
            onSubmit={handleNewsletterSubmit}
            className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
            noValidate
          >
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => {
                setNewsletterEmail(e.target.value);
                if (newsletterFeedback) setNewsletterFeedback(null);
              }}
              placeholder="you@example.com"
              aria-label="Email address"
              className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            <Button type="submit">Subscribe</Button>
          </form>
          {newsletterFeedback && (
            <p
              className={`mt-3 text-xs font-medium ${
                newsletterFeedback.type === 'error'
                  ? 'text-[var(--color-danger)]'
                  : 'text-[var(--color-success)]'
              }`}
            >
              {newsletterFeedback.text}
            </p>
          )}
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </MainLayout>
  );
}
