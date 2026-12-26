import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CloseIcon, SlidersIcon } from '../../assets/icons/Icons';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import { ProductFilters } from '../../components/products/ProductFilters';
import { ProductGrid } from '../../components/products/ProductGrid';
import { ProductList } from '../../components/products/ProductList';
import { ProductSort } from '../../components/products/ProductSort';
import { QuickViewModal } from '../../components/products/QuickViewModal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { MainLayout } from '../../layouts/MainLayout';
import { getCategories } from '../../services/categoryService';
import { getProductBrands, getProducts } from '../../services/productService';
import { adaptProduct } from '../../utils/productAdapter';

const ITEMS_PER_PAGE = 12;

export function ProductsPage() {
  const { category: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      category: routeCategory || searchParams.get('category') || '',
      brand: searchParams.get('brand') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: searchParams.get('minRating') || '',
      inStock: searchParams.get('inStock') || '',
      sort: searchParams.get('sort') || 'relevance',
      page: Number(searchParams.get('page')) || 1,
    }),
    [routeCategory, searchParams]
  );

  // Sync debounced search input to URL query params
  useEffect(() => {
    const currentQ = searchParams.get('q') || '';
    const trimmed = debouncedSearch.trim();
    if (trimmed !== currentQ) {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set('q', trimmed);
      else next.delete('q');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch, searchParams, setSearchParams]);

  // Keep input in sync when URL changes externally (e.g. Navbar search)
  useEffect(() => {
    const urlQ = searchParams.get('q') || '';
    if (urlQ !== searchInput) {
      setSearchInput(urlQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Load categories & brands once
  useEffect(() => {
    Promise.all([getCategories(), getProductBrands()])
      .then(([catRes, brandRes]) => {
        setCategories(catRes.data || []);
        setBrands(brandRes.data || []);
      })
      .catch(() => {});
  }, []);

  const updateFilters = useCallback(
    (patch) => {
      if (patch.category !== undefined && routeCategory) {
        const next = new URLSearchParams(searchParams);
        next.delete('page');
        const target = patch.category ? `/category/${patch.category}` : '/shop';
        navigate(`${target}${next.toString() ? `?${next.toString()}` : ''}`);
        return;
      }

      const next = new URLSearchParams(searchParams);
      for (const [key, val] of Object.entries(patch)) {
        if (val === '' || val === null || val === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      }
      if (patch.page === undefined) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [navigate, routeCategory, searchParams, setSearchParams]
  );

  const clearAllFilters = useCallback(() => {
    setSearchInput('');
    if (routeCategory) {
      navigate('/shop');
    } else {
      setSearchParams({});
    }
  }, [navigate, routeCategory, setSearchParams]);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getProducts({
        search: filters.q || undefined,
        category: filters.category || undefined,
        brand: filters.brand || undefined,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        minRating: filters.minRating || undefined,
        inStock: filters.inStock || undefined,
        sort: filters.sort,
        page: filters.page,
        limit: ITEMS_PER_PAGE,
      });

      setProducts((res.data || []).map(adaptProduct));
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const activeCategoryObj = categories.find(
    (c) => c.slug === filters.category || c.id === filters.category
  );

  const activeChips = [];
  if (filters.q) activeChips.push({ key: 'q', label: `Search: "${filters.q}"` });
  if (filters.brand) activeChips.push({ key: 'brand', label: `Brand: ${filters.brand}` });
  if (filters.minPrice) activeChips.push({ key: 'minPrice', label: `Min: ₹${filters.minPrice}` });
  if (filters.maxPrice) activeChips.push({ key: 'maxPrice', label: `Max: ₹${filters.maxPrice}` });
  if (filters.minRating) activeChips.push({ key: 'minRating', label: `${filters.minRating}★+` });
  if (filters.inStock === 'true') activeChips.push({ key: 'inStock', label: 'In Stock' });

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Shop', to: '/shop' },
            ...(activeCategoryObj
              ? [{ label: activeCategoryObj.name }]
              : routeCategory
                ? [{ label: routeCategory }]
                : []),
          ]}
        />

        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 border-b border-[var(--border-default)] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {activeCategoryObj ? activeCategoryObj.name : 'All Products'}
            </h1>
            {activeCategoryObj?.description && (
              <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
                {activeCategoryObj.description}
              </p>
            )}
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Showing{' '}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {pagination.total}
              </span>{' '}
              {pagination.total === 1 ? 'product' : 'products'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={(val) => updateFilters({ q: val.trim() })}
              placeholder="Search name, brand, SKU..."
              className="sm:w-64"
            />

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden"
              >
                <SlidersIcon className="h-4 w-4" />
                <span>Filters</span>
              </Button>

              <ProductSort
                value={filters.sort}
                onChange={(val) => updateFilters({ sort: val })}
              />

              <div className="hidden rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5 sm:inline-flex">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  List
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <Badge key={chip.key} variant="primary" className="gap-1.5 pr-1.5">
                <span>{chip.label}</span>
                <button
                  type="button"
                  aria-label={`Remove ${chip.label}`}
                  onClick={() => {
                    if (chip.key === 'q') setSearchInput('');
                    updateFilters({ [chip.key]: '' });
                  }}
                  className="rounded-full p-0.5 hover:bg-black/10 cursor-pointer"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </Badge>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={fetchCatalog}>
              Retry
            </Button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-4">
          {/* Desktop Sidebar */}
          <aside className="hidden h-fit rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:block">
            <ProductFilters
              categories={categories}
              brands={brands}
              filters={filters}
              onChange={updateFilters}
              onClearAll={clearAllFilters}
            />
          </aside>

          {/* Results */}
          <div className="lg:col-span-3">
            {viewMode === 'list' ? (
              <ProductList
                products={products}
                loading={loading}
                onQuickView={setQuickViewProduct}
                onResetFilters={clearAllFilters}
              />
            ) : (
              <ProductGrid
                products={products}
                loading={loading}
                onQuickView={setQuickViewProduct}
                emptyTitle={
                  routeCategory && !activeCategoryObj
                    ? 'Category not found or empty'
                    : 'No matching products'
                }
                emptyDescription="Try clearing filters or searching with different keywords."
                onResetFilters={clearAllFilters}
              />
            )}

            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(page) => updateFilters({ page })}
            />
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer Modal */}
      <Modal
        isOpen={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Products"
      >
        <ProductFilters
          categories={categories}
          brands={brands}
          filters={filters}
          onChange={(patch) => {
            updateFilters(patch);
          }}
          onClearAll={() => {
            clearAllFilters();
            setMobileFiltersOpen(false);
          }}
        />
        <div className="mt-6">
          <Button className="w-full" onClick={() => setMobileFiltersOpen(false)}>
            Show Results
          </Button>
        </div>
      </Modal>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </MainLayout>
  );
}
