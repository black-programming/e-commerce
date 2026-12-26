import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input } from '../ui/Input';

export function ProductFilters({
  categories = [],
  brands = [],
  filters,
  onChange,
  onClearAll,
  hideCategoryFilter = false,
}) {
  const selectedBrands = filters.brand
    ? filters.brand.split(',').filter(Boolean)
    : [];

  const toggleBrand = (brandName) => {
    const next = selectedBrands.includes(brandName)
      ? selectedBrands.filter((b) => b !== brandName)
      : [...selectedBrands, brandName];
    onChange({ brand: next.join(',') });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
        >
          Clear all
        </button>
      </div>

      {/* Category Filter */}
      {!hideCategoryFilter && (
        <div className="space-y-2.5 border-t border-[var(--border-default)] pt-4">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Category
          </h3>
          <div className="space-y-1.5 text-sm">
            <label className="flex cursor-pointer items-center gap-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <input
                type="radio"
                name="categoryFilter"
                checked={!filters.category}
                onChange={() => onChange({ category: '' })}
                className="accent-[var(--color-primary)]"
              />
              <span>All Categories</span>
            </label>
            {categories.map((cat) => (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center justify-between gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="categoryFilter"
                    checked={filters.category === cat.slug || filters.category === cat.id}
                    onChange={() => onChange({ category: cat.slug })}
                    className="accent-[var(--color-primary)]"
                  />
                  <span>{cat.name}</span>
                </span>
                {cat._count?.products !== undefined && (
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {cat._count.products}
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Brand Filter */}
      {brands.length > 0 && (
        <div className="space-y-2.5 border-t border-[var(--border-default)] pt-4">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Brand
          </h3>
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
            {brands.map((brandName) => (
              <Checkbox
                key={brandName}
                label={brandName}
                checked={selectedBrands.includes(brandName)}
                onChange={() => toggleBrand(brandName)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-3 border-t border-[var(--border-default)] pt-4">
        <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            placeholder="Min"
            aria-label="Minimum price"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
          />
          <Input
            type="number"
            min="0"
            placeholder="Max"
            aria-label="Maximum price"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹3k', min: '', max: '3000' },
            { label: '₹3k–₹8k', min: '3000', max: '8000' },
            { label: '₹8k+', min: '8000', max: '' },
          ].map((preset) => (
            <Button
              key={preset.label}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onChange({ minPrice: preset.min, maxPrice: preset.max })}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Rating Filter */}
      <div className="space-y-2.5 border-t border-[var(--border-default)] pt-4">
        <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Minimum Rating
        </h3>
        <div className="space-y-1.5 text-sm">
          {[
            { value: '', label: 'Any Rating' },
            { value: '4.5', label: '4.5★ & above' },
            { value: '4', label: '4.0★ & above' },
            { value: '3', label: '3.0★ & above' },
          ].map((opt) => (
            <label
              key={opt.label}
              className="flex cursor-pointer items-center gap-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <input
                type="radio"
                name="ratingFilter"
                checked={filters.minRating === opt.value}
                onChange={() => onChange({ minRating: opt.value })}
                className="accent-[var(--color-primary)]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-[var(--border-default)] pt-4">
        <Checkbox
          label="In stock only"
          checked={filters.inStock === 'true'}
          onChange={(e) => onChange({ inStock: e.target.checked ? 'true' : '' })}
        />
      </div>
    </div>
  );
}
