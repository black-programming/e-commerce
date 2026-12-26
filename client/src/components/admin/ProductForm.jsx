import { useEffect, useState } from 'react';
import { CloseIcon, PlusIcon, TrashIcon } from '../../assets/icons/Icons';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

export function ProductForm({
  initialProduct = null,
  categories = [],
  onSubmit,
  onUploadImages,
  onDeleteImage,
  onReorderImages,
  submitting = false,
  submitLabel = 'Save Product',
}) {
  const [form, setForm] = useState({
    title: initialProduct?.title || '',
    sku: initialProduct?.sku || '',
    categoryId: initialProduct?.categoryId || categories[0]?.id || '',
    brand: initialProduct?.brand || '',
    shortDescription: initialProduct?.shortDescription || '',
    description: initialProduct?.description || '',
    price: initialProduct?.price !== undefined ? String(initialProduct.price) : '',
    compareAtPrice:
      initialProduct?.compareAtPrice !== null && initialProduct?.compareAtPrice !== undefined
        ? String(initialProduct.compareAtPrice)
        : '',
    costPrice:
      initialProduct?.costPrice !== null && initialProduct?.costPrice !== undefined
        ? String(initialProduct.costPrice)
        : '',
    taxRate: initialProduct?.taxRate !== undefined ? String(initialProduct.taxRate) : '0',
    stockQuantity:
      initialProduct?.inventory?.stockQuantity !== undefined
        ? String(initialProduct.inventory.stockQuantity)
        : '0',
    lowStockThreshold:
      initialProduct?.inventory?.lowStockThreshold !== undefined
        ? String(initialProduct.inventory.lowStockThreshold)
        : '5',
    weight: initialProduct?.weight || '',
    dimensions: initialProduct?.dimensions || '',
    material: initialProduct?.material || '',
    tagsInput: Array.isArray(initialProduct?.tags) ? initialProduct.tags.join(', ') : '',
    isActive: initialProduct?.isActive ?? true,
    isFeatured: initialProduct?.isFeatured ?? false,
  });

  const [variants, setVariants] = useState(initialProduct?.variants || []);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!form.categoryId && categories.length > 0) {
      setForm((prev) => ({ ...prev, categoryId: categories[0].id }));
    }
  }, [categories, form.categoryId]);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(f.type)
    );
    setPendingFiles((prev) => [...prev, ...valid].slice(0, 6));
    const nextPreviews = valid.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPreviews((prev) => [...prev, ...nextPreviews].slice(0, 6));
  };

  const removePendingFile = (idx) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      { name: '', sku: '', price: form.price || '0', stockQuantity: 0, isAvailable: true },
    ]);
  };

  const updateVariantField = (idx, field, value) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  };

  const removeVariantRow = (idx) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.title.trim().length < 2) nextErrors.title = 'Product name is required (min 2 chars).';
    if (form.sku.trim().length < 2) nextErrors.sku = 'SKU is required.';
    if (!form.categoryId) nextErrors.categoryId = 'Select a category.';
    if (form.description.trim().length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    }
    const priceNum = Number(form.price);
    if (!priceNum || priceNum <= 0) nextErrors.price = 'Selling price must be greater than 0.';
    if (form.compareAtPrice && Number(form.compareAtPrice) < priceNum) {
      nextErrors.compareAtPrice = 'Regular price must be >= selling price.';
    }
    if (Number(form.stockQuantity) < 0) {
      nextErrors.stockQuantity = 'Stock cannot be negative.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      sku: form.sku.trim(),
      categoryId: form.categoryId,
      brand: form.brand.trim() || null,
      shortDescription: form.shortDescription.trim() || null,
      description: form.description.trim(),
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      costPrice: form.costPrice ? Number(form.costPrice) : null,
      taxRate: Number(form.taxRate || 0),
      stockQuantity: Number(form.stockQuantity || 0),
      lowStockThreshold: Number(form.lowStockThreshold || 5),
      weight: form.weight.trim() || null,
      dimensions: form.dimensions.trim() || null,
      material: form.material.trim() || null,
      tags,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      ...(!initialProduct && variants.length > 0
        ? {
            variants: variants.map((v) => ({
              name: v.name.trim(),
              sku: v.sku.trim(),
              price: Number(v.price),
              stockQuantity: Number(v.stockQuantity || 0),
              isAvailable: v.isAvailable ?? true,
            })),
          }
        : {}),
    };

    onSubmit(payload, pendingFiles);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Basic Information */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Basic Information</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Input
            label="Product Name *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
          />
          <Input
            label="SKU *"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            error={errors.sku}
          />
          <Select
            label="Category *"
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            error={errors.categoryId}
            options={categories.map((c) => ({
              value: c.id,
              label: c.isActive ? c.name : `${c.name} (Inactive)`,
            }))}
          />
          <Input
            label="Brand"
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
          />
          <div className="sm:col-span-2">
            <Input
              label="Short Description"
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium text-[var(--text-primary)]">
              Full Description *
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            {errors.description && (
              <p className="text-xs text-[var(--color-danger)]">{errors.description}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-6 sm:col-span-2 pt-1">
            <Checkbox
              label="Active (visible in storefront)"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <Checkbox
              label="Featured product"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
          </div>
        </div>
      </section>

      {/* Pricing & Inventory */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Pricing</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Selling / Sale Price (₹) *"
              type="number"
              min="1"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              error={errors.price}
            />
            <Input
              label="Regular / MRP Price (₹)"
              type="number"
              min="0"
              step="0.01"
              value={form.compareAtPrice}
              onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
              error={errors.compareAtPrice}
            />
            <Input
              label="Cost Price (Admin Only)"
              type="number"
              min="0"
              step="0.01"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
            />
            <Input
              label="Tax Rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
            />
          </div>
        </section>

        <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Inventory</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Stock Quantity *"
              type="number"
              min="0"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              error={errors.stockQuantity}
            />
            <Input
              label="Low-Stock Threshold"
              type="number"
              min="0"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
            />
          </div>
        </section>
      </div>

      {/* Product Specifications & Details */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Specifications &amp; Metadata
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Weight"
            placeholder="e.g. 245 g"
            value={form.weight}
            onChange={(e) => setForm({ ...form, weight: e.target.value })}
          />
          <Input
            label="Dimensions"
            placeholder="e.g. 18 × 14 × 7 cm"
            value={form.dimensions}
            onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
          />
          <Input
            label="Material"
            placeholder="e.g. Anodized Aluminum"
            value={form.material}
            onChange={(e) => setForm({ ...form, material: e.target.value })}
          />
          <Input
            label="Tags (comma-separated)"
            placeholder="wireless, audio, anc"
            value={form.tagsInput}
            onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
          />
        </div>
      </section>

      {/* Optional Variants */}
      {!initialProduct && (
        <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Product Variants (Optional)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Add variants only if this product comes in multiple sizes, colors, or capacities.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={addVariantRow}>
              <PlusIcon className="h-4 w-4" />
              <span>Add Variant</span>
            </Button>
          </div>

          {variants.length > 0 && (
            <div className="mt-4 space-y-3">
              {variants.map((variant, idx) => (
                <div
                  key={`var-${idx}`}
                  className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 sm:grid-cols-5 sm:items-end"
                >
                  <Input
                    label="Variant Name"
                    placeholder="Black / 256GB"
                    value={variant.name}
                    onChange={(e) => updateVariantField(idx, 'name', e.target.value)}
                  />
                  <Input
                    label="Variant SKU"
                    placeholder="SKU-VAR-1"
                    value={variant.sku}
                    onChange={(e) => updateVariantField(idx, 'sku', e.target.value)}
                  />
                  <Input
                    label="Price (₹)"
                    type="number"
                    value={variant.price}
                    onChange={(e) => updateVariantField(idx, 'price', e.target.value)}
                  />
                  <Input
                    label="Stock"
                    type="number"
                    value={variant.stockQuantity}
                    onChange={(e) => updateVariantField(idx, 'stockQuantity', e.target.value)}
                  />
                  <Button variant="ghost" size="sm" onClick={() => removeVariantRow(idx)}>
                    <TrashIcon className="h-4 w-4 text-[var(--color-danger)]" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Images */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Product Images</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          JPEG, PNG, WebP, or AVIF up to 5 MB each (max 6 images per upload).
        </p>

        {initialProduct?.images?.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {initialProduct.images.map((img) => (
              <div
                key={img.id}
                className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2"
              >
                <img
                  src={img.url}
                  alt={img.altText || initialProduct.title}
                  className="aspect-square w-full rounded object-cover"
                />
                <div className="mt-2 flex items-center justify-between gap-1">
                  {img.isPrimary ? (
                    <Badge variant="primary">Primary</Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReorderImages && onReorderImages(img.id)}
                      className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Set Main
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteImage && onDeleteImage(img.id)}
                    aria-label="Delete image"
                    className="rounded p-1 text-[var(--color-danger)] hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileSelect}
            className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-[var(--radius-sm)] file:border-0 file:bg-[var(--color-primary-soft)] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[var(--color-primary)] cursor-pointer"
          />
        </div>

        {previews.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {previews.map((p, idx) => (
              <div
                key={p.url}
                className="relative h-20 w-20 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-default)]"
              >
                <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePendingFile(idx)}
                  aria-label="Remove preview"
                  className="absolute top-1 right-1 rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
            {initialProduct && onUploadImages && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onUploadImages(pendingFiles);
                  setPendingFiles([]);
                  setPreviews([]);
                }}
              >
                Upload Selected
              </Button>
            )}
          </div>
        )}
      </section>

      <div className="flex justify-end gap-3">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
