import { ApiError } from '../utils/ApiError.js';

/**
 * Centralized shipping configuration.
 * Never trust shipping prices submitted from the client.
 */
const SHIPPING_METHODS = Object.freeze({
  STANDARD: {
    id: 'STANDARD',
    name: 'Standard Delivery',
    description: 'Reliable ground shipping',
    estimatedDays: '4–6 business days',
    baseFee: 99,
    freeAbove: 1999,
  },
  EXPRESS: {
    id: 'EXPRESS',
    name: 'Express Delivery',
    description: 'Priority air dispatch',
    estimatedDays: '1–2 business days',
    baseFee: 199,
    freeAbove: null,
  },
});

export function getShippingMethods() {
  return Object.values(SHIPPING_METHODS);
}

/**
 * Calculates authoritative shipping fee in integer paise.
 */
export function calculateShippingFeePaise(methodId = 'STANDARD', subtotalPaise = 0) {
  const key = String(methodId).trim().toUpperCase();
  const method = SHIPPING_METHODS[key];

  if (!method) {
    throw new ApiError(400, `Invalid shipping method "${methodId}".`);
  }

  if (subtotalPaise <= 0) {
    return { method, feePaise: 0 };
  }

  const freeAbovePaise = method.freeAbove !== null ? Math.round(method.freeAbove * 100) : null;
  const isFree = freeAbovePaise !== null && subtotalPaise >= freeAbovePaise;
  const feePaise = isFree ? 0 : Math.round(method.baseFee * 100);

  return { method, feePaise };
}
