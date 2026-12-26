import { Select } from '../ui/Select';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Sort: Relevance' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
  { value: 'rating', label: 'Highest Rated' },
];

export function ProductSort({ value, onChange }) {
  return (
    <Select
      aria-label="Sort products"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={SORT_OPTIONS}
      className="min-w-48"
    />
  );
}
