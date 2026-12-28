import { useCallback, useEffect, useState } from 'react';
import { StarIcon } from '../../assets/icons/Icons';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import {
  createProductReview,
  deleteReviewApi,
  getProductReviews,
  updateReviewApi,
} from '../../services/engagementService';
import { Pagination } from '../common/Pagination';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export function ProductReviewsSection({ productId }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useStore();

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ avgRating: 0, totalReviews: 0, distribution: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProductReviews(productId, { page, limit: 6, sort });
      setReviews(res.data?.items || []);
      setSummary(res.data?.summary || { avgRating: 0, totalReviews: 0, distribution: [] });
      setPagination(res.data?.pagination || { page: 1, totalPages: 1 });
    } catch {
      // Keep current state
    } finally {
      setLoading(false);
    }
  }, [productId, page, sort]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      if (editingId) {
        await updateReviewApi(editingId, { rating, title: title.trim(), comment: comment.trim() });
        showToast('Review updated');
      } else {
        await createProductReview(productId, { rating, title: title.trim(), comment: comment.trim() });
        showToast('Review submitted');
      }
      setEditingId(null);
      setTitle('');
      setComment('');
      setRating(5);
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Unable to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (review) => {
    setEditingId(review.id);
    setRating(review.rating);
    setTitle(review.title || '');
    setComment(review.comment || '');
  };

  const handleDelete = async (reviewId) => {
    try {
      await deleteReviewApi(reviewId);
      showToast('Review deleted');
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Unable to delete review');
    }
  };

  return (
    <section className="mt-14 border-t border-[var(--border-default)] pt-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Customer Reviews ({summary.totalReviews})
        </h2>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort reviews"
          className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="highest">Highest Rated</option>
          <option value="lowest">Lowest Rated</option>
        </select>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Rating Summary + Distribution */}
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-3xl font-bold text-[var(--text-primary)]">
              {Number(summary.avgRating || 0).toFixed(1)}
            </span>
            <span className="text-xs text-[var(--text-muted)]">out of 5</span>
          </div>
          <div className="space-y-2">
            {(summary.distribution || []).map((row) => {
              const pct = summary.totalReviews
                ? Math.round((row.count / summary.totalReviews) * 100)
                : 0;
              return (
                <div key={row.stars} className="flex items-center gap-2 text-xs">
                  <span className="w-10 font-mono-num text-[var(--text-secondary)]">
                    {row.stars} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono-num text-[var(--text-muted)]">
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>

          {isAuthenticated ? (
            <form onSubmit={handleSubmit} className="space-y-3 border-t border-[var(--border-default)] pt-4">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {editingId ? 'Edit Your Review' : 'Write a Review'}
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} stars`}
                    className="cursor-pointer"
                  >
                    <StarIcon
                      className={`h-5 w-5 ${
                        star <= rating ? 'text-amber-400' : 'text-[var(--border-default)]'
                      }`}
                      filled={star <= rating}
                    />
                  </button>
                ))}
              </div>
              <Input
                placeholder="Title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                rows={3}
                required
                placeholder="Share your experience (verified delivered buyers only)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" isLoading={submitting}>
                  {editingId ? 'Update' : 'Submit Review'}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingId(null);
                      setTitle('');
                      setComment('');
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <p className="border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-muted)]">
              Sign in after receiving your order to leave a verified-purchase review.
            </p>
          )}
        </div>

        {/* Review List */}
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <p className="py-6 text-sm text-[var(--text-muted)]">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
              No reviews yet. Be the first verified buyer to review this product.
            </p>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {rev.user?.name || 'Customer'}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <Badge variant="success">Verified Purchase</Badge>
                      )}
                    </div>
                    <p className="font-mono-num text-xs text-amber-500">
                      {'★'.repeat(rev.rating)}
                      <span className="text-[var(--text-muted)]">
                        {' '}
                        • {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                  {(user?.id === rev.userId || user?.role === 'ADMIN') && (
                    <div className="flex gap-2 text-xs">
                      {user?.id === rev.userId && (
                        <button
                          type="button"
                          onClick={() => handleEdit(rev)}
                          className="text-[var(--color-primary)] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        className="text-[var(--color-danger)] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
                {rev.title && (
                  <p className="mt-2 font-semibold text-[var(--text-primary)]">{rev.title}</p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {rev.comment}
                </p>
              </article>
            ))
          )}

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </div>
      </div>
    </section>
  );
}
