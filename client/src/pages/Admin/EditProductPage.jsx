import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductForm } from '../../components/admin/ProductForm';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getCategories } from '../../services/categoryService';
import {
  deleteProductImage,
  getProductById,
  reorderProductImages,
  updateProduct,
  uploadProductImages,
} from '../../services/productService';

export function EditProductPage() {
  const { id } = useParams();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        getProductById(id),
        getCategories({ includeInactive: true }),
      ]);
      setProduct(prodRes.data);
      setCategories(catRes.data || []);
    } catch (err) {
      setApiError(err.message || 'Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleSubmit = async (payload, pendingFiles) => {
    setApiError('');
    setSubmitting(true);
    try {
      await updateProduct(id, payload);

      if (pendingFiles && pendingFiles.length > 0) {
        const formData = new FormData();
        pendingFiles.forEach((file) => formData.append('images', file));
        await uploadProductImages(id, formData);
      }

      showToast('Product updated successfully');
      navigate('/admin/products');
    } catch (err) {
      setApiError(err.message || 'Failed to update product.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadImages = async (files) => {
    if (!files || files.length === 0) return;
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));
      await uploadProductImages(id, formData);
      showToast('Images uploaded');
      loadProduct();
    } catch (err) {
      setApiError(err.message || 'Image upload failed.');
    }
  };

  const handleDeleteImage = async (imageId) => {
    try {
      await deleteProductImage(id, imageId);
      showToast('Image deleted');
      loadProduct();
    } catch (err) {
      setApiError(err.message || 'Failed to delete image.');
    }
  };

  const handleSetPrimary = async (imageId) => {
    if (!product?.images) return;
    try {
      const orderedIds = [
        imageId,
        ...product.images.filter((img) => img.id !== imageId).map((img) => img.id),
      ];
      await reorderProductImages(id, { imageIds: orderedIds, primaryImageId: imageId });
      showToast('Primary image updated');
      loadProduct();
    } catch (err) {
      setApiError(err.message || 'Failed to reorder images.');
    }
  };

  return (
    <AdminLayout title="Edit Product">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/products"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            ← Back to Products
          </Link>
          {product && (
            <Link
              to={`/admin/products/${product.id}`}
              className="text-xs font-medium text-[var(--text-secondary)] hover:underline"
            >
              View Product Details
            </Link>
          )}
        </div>

        {apiError && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {apiError}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading product details..." />
        ) : product ? (
          <ProductForm
            initialProduct={product}
            categories={categories}
            onSubmit={handleSubmit}
            onUploadImages={handleUploadImages}
            onDeleteImage={handleDeleteImage}
            onReorderImages={handleSetPrimary}
            submitting={submitting}
            submitLabel="Update Product"
          />
        ) : null}
      </div>
    </AdminLayout>
  );
}
