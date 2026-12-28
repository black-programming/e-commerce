import { z } from 'zod';

const phoneRegex = /^[+]?[0-9\s-]{7,20}$/;
const postalCodeRegex = /^[A-Za-z0-9\s-]{4,12}$/;

export const addressIdParamSchema = z.object({
  id: z.string().uuid('Invalid address ID format'),
});

const baseAddressFields = {
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number').optional(),
  phoneNumber: z.string().trim().regex(phoneRegex, 'Enter a valid phone number').optional(),
  alternatePhoneNumber: z
    .string()
    .trim()
    .regex(phoneRegex, 'Enter a valid alternate phone number')
    .nullable()
    .optional()
    .or(z.literal('')),
  addressLine1: z.string().trim().min(5, 'Address line 1 is required').max(255),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  landmark: z.string().trim().max(150).nullable().optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  postalCode: z.string().trim().regex(postalCodeRegex, 'Enter a valid postal code'),
  country: z.string().trim().min(2).max(100).default('India'),
  label: z.string().trim().max(40).nullable().optional(),
  addressType: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
  isDefault: z.boolean().optional(),
};

export const createAddressSchema = z
  .object(baseAddressFields)
  .strict()
  .refine((data) => Boolean(data.phone || data.phoneNumber), {
    message: 'Phone number is required',
    path: ['phoneNumber'],
  })
  .transform(({ phoneNumber, alternatePhoneNumber, ...rest }) => ({
    ...rest,
    phone: rest.phone || phoneNumber,
    alternatePhoneNumber: alternatePhoneNumber || null,
  }));

export const updateAddressSchema = z
  .object({
    fullName: baseAddressFields.fullName.optional(),
    phone: baseAddressFields.phone,
    phoneNumber: baseAddressFields.phoneNumber,
    alternatePhoneNumber: baseAddressFields.alternatePhoneNumber,
    addressLine1: baseAddressFields.addressLine1.optional(),
    addressLine2: baseAddressFields.addressLine2,
    landmark: baseAddressFields.landmark,
    city: baseAddressFields.city.optional(),
    state: baseAddressFields.state.optional(),
    postalCode: baseAddressFields.postalCode.optional(),
    country: z.string().trim().min(2).max(100).optional(),
    label: baseAddressFields.label,
    addressType: z.enum(['HOME', 'WORK', 'OTHER']).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict()
  .transform(({ phoneNumber, alternatePhoneNumber, ...rest }) => ({
    ...rest,
    ...(rest.phone !== undefined || phoneNumber !== undefined
      ? { phone: rest.phone || phoneNumber }
      : {}),
    ...(alternatePhoneNumber !== undefined
      ? { alternatePhoneNumber: alternatePhoneNumber || null }
      : {}),
  }));
