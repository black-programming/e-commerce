import { useState } from 'react';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

export function AddressForm({
  initialAddress = null,
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const [form, setForm] = useState({
    fullName: initialAddress?.fullName || '',
    phone: initialAddress?.phone || initialAddress?.phoneNumber || '',
    alternatePhoneNumber: initialAddress?.alternatePhoneNumber || '',
    addressLine1: initialAddress?.addressLine1 || '',
    addressLine2: initialAddress?.addressLine2 || '',
    landmark: initialAddress?.landmark || '',
    city: initialAddress?.city || '',
    state: initialAddress?.state || '',
    postalCode: initialAddress?.postalCode || '',
    country: initialAddress?.country || 'India',
    label: initialAddress?.label || '',
    addressType: initialAddress?.addressType || 'HOME',
    isDefault: initialAddress?.isDefault ?? false,
  });

  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.fullName.trim().length < 2) nextErrors.fullName = 'Full name is required.';
    if (!/^[+]?[0-9\s-]{7,20}$/.test(form.phone.trim())) {
      nextErrors.phone = 'Enter a valid phone number.';
    }
    if (form.addressLine1.trim().length < 5) {
      nextErrors.addressLine1 = 'Street address is required.';
    }
    if (form.city.trim().length < 2) nextErrors.city = 'City is required.';
    if (form.state.trim().length < 2) nextErrors.state = 'State is required.';
    if (!/^[A-Za-z0-9\s-]{4,12}$/.test(form.postalCode.trim())) {
      nextErrors.postalCode = 'Enter a valid postal code.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      alternatePhoneNumber: form.alternatePhoneNumber.trim() || null,
      addressLine1: form.addressLine1.trim(),
      addressLine2: form.addressLine2.trim() || null,
      landmark: form.landmark.trim() || null,
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
      country: form.country.trim() || 'India',
      label: form.label.trim() || null,
      addressType: form.addressType,
      isDefault: form.isDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Full Name *"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          error={errors.fullName}
        />
        <Input
          label="Phone Number *"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          error={errors.phone}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Alternate Phone (Optional)"
          type="tel"
          value={form.alternatePhoneNumber}
          onChange={(e) => setForm({ ...form, alternatePhoneNumber: e.target.value })}
        />
        <Select
          label="Address Type"
          value={form.addressType}
          onChange={(e) => setForm({ ...form, addressType: e.target.value })}
          options={[
            { value: 'HOME', label: 'Home' },
            { value: 'WORK', label: 'Work' },
            { value: 'OTHER', label: 'Other' },
          ]}
        />
      </div>

      <Input
        label="Address Line 1 *"
        placeholder="House / Flat no., Building, Street"
        value={form.addressLine1}
        onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
        error={errors.addressLine1}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Address Line 2 (Optional)"
          placeholder="Apartment, Suite, Area"
          value={form.addressLine2}
          onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
        />
        <Input
          label="Landmark (Optional)"
          placeholder="Near metro station, mall..."
          value={form.landmark}
          onChange={(e) => setForm({ ...form, landmark: e.target.value })}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label="City *"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
          error={errors.city}
        />
        <Input
          label="State *"
          value={form.state}
          onChange={(e) => setForm({ ...form, state: e.target.value })}
          error={errors.state}
        />
        <Input
          label="Postal Code *"
          value={form.postalCode}
          onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
          error={errors.postalCode}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Country"
          value={form.country}
          onChange={(e) => setForm({ ...form, country: e.target.value })}
        />
        <Input
          label="Custom Label (Optional)"
          placeholder="e.g. Parents' House"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
        />
      </div>

      <div className="pt-1">
        <Checkbox
          label="Set as default delivery address"
          checked={form.isDefault}
          onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
        />
      </div>

      <div className="flex justify-end gap-2 pt-3">
        {onCancel && (
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting ? 'Saving...' : initialAddress ? 'Update Address' : 'Save Address'}
        </Button>
      </div>
    </form>
  );
}
