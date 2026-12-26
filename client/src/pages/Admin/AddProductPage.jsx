import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductForm } from '../../components/admin/ProductForm';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getCategories } from '../../services/categoryService';
import { createProduct, uploadProductImages } from '../../services/productService';

export function AddProductPage() {
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    getCategories({ includeInactive: true })
      .then((res) => setCategories(res.data || []))
      .catch((err) => setApiError(err.message || 'Unable to load categories.'));
  }, []);

  const handleSubmit = async (payload, pendingFiles) => {
    setApiError('');
    setSubmitting(true);
    try {
      const res = await createProduct(payload);
      const created = res.data;

      if (pendingFiles && pendingFiles.length > 0) {
        const formData = new FormData();
        pendingFiles.forEach((file) => formData.append('images', file));
        try {
          await uploadProductImages(created.id, formData);
        } catch (imgErr) {
          showToast(imgErr.message || 'Product created, but image upload failed.');
          navigate(`/admin/products/${created.id}/edit`);
          return;
        }
      }

      showToast(`Created "${created.title}"`);
      navigate('/admin/products');
    } catch (err) {
      setApiError(err.message || 'Failed to create product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Add Product">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/products"
            className="text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            ← Back to Products
          </Link>
        </div>

        {apiError && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {apiError}
          </div>
        )}

        <ProductForm
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Create Product"
        />
      </div>
    </AdminLayout>
  );
}
