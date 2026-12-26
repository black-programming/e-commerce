import { PackageIcon } from '../../assets/icons/Icons';
import { EmptyState } from '../ui/EmptyState';

export function ProductEmptyState({
  title = 'No products found',
  description = 'Try adjusting your search query or clearing some filters.',
  actionLabel = 'Clear All Filters',
  onAction,
}) {
  return (
    <EmptyState
      icon={<PackageIcon className="h-6 w-6" />}
      title={title}
      description={description}
      actionLabel={onAction ? actionLabel : undefined}
      onAction={onAction}
    />
  );
}
