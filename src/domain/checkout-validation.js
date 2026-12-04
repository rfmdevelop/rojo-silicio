/**
 * Checkout form rules (RF-38, RF-39, RUI-03). Messages are in Spanish: they reach the user.
 * Card fields are only required with Visa or Mastercard; with PayPal or QR they are ignored.
 */

export const PAYMENT_METHODS = Object.freeze(['visa', 'mastercard', 'paypal', 'qr']);
export const CARD_METHODS = Object.freeze(['visa', 'mastercard']);

/** @param {string} method */
export const needsCard = (method) => CARD_METHODS.includes(method);

const REQUIRED = 'Este campo es obligatorio.';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const digits = (value) => String(value ?? '').replace(/\D/g, '');

/**
 * @typedef {{ fullName?: string, phone?: string, email?: string, city?: string, address?: string, method?: string, cardNumber?: string, expiry?: string, cvv?: string }} CheckoutForm
 */

/**
 * Error message of one field, or `null` if it is valid.
 * @param {keyof CheckoutForm} field
 * @param {CheckoutForm} form
 * @param {Date} now
 * @returns {string | null}
 */
export function validateField(field, form, now) {
  const value = String(form[field] ?? '').trim();
  switch (field) {
    case 'fullName':
    case 'city':
    case 'address':
      return value === '' ? REQUIRED : null;
    case 'phone':
      if (value === '') return REQUIRED;
      return /^\d{8}$/.test(value) ? null : 'El teléfono debe tener 8 dígitos.';
    case 'email':
      if (value === '') return REQUIRED;
      return EMAIL.test(value) ? null : 'Ingresa un correo válido, por ejemplo nombre@dominio.com.';
    case 'method':
      return PAYMENT_METHODS.includes(value) ? null : 'Elige un método de pago.';
    case 'cardNumber':
      if (!needsCard(form.method ?? '')) return null;
      if (value === '') return REQUIRED;
      return digits(value).length === 16 ? null : 'La tarjeta debe tener 16 dígitos.';
    case 'expiry': {
      if (!needsCard(form.method ?? '')) return null;
      if (value === '') return REQUIRED;
      const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value);
      if (!match || Number(match[1]) < 1 || Number(match[1]) > 12) return 'Escribe la expiración como MM/AA.';
      // A card is valid through the last day of its month.
      const lastValidMonth = (2000 + Number(match[2])) * 12 + Number(match[1]) - 1;
      return lastValidMonth >= now.getFullYear() * 12 + now.getMonth() ? null : 'La fecha de expiración debe ser futura.';
    }
    case 'cvv':
      if (!needsCard(form.method ?? '')) return null;
      if (value === '') return REQUIRED;
      return /^\d{3,4}$/.test(value) ? null : 'El CVV debe tener 3 o 4 dígitos.';
    default:
      return null;
  }
}

/** Fields in the order they appear on the page. */
export const CHECKOUT_FIELDS = Object.freeze(['fullName', 'phone', 'email', 'city', 'address', 'method', 'cardNumber', 'expiry', 'cvv']);

/**
 * Validates the whole form. `errors` only has the fields that failed, in page order.
 * @param {CheckoutForm} form
 * @param {Date} now
 * @returns {{ ok: boolean, errors: Record<string, string> }}
 */
export function validateCheckout(form, now) {
  const errors = {};
  for (const field of CHECKOUT_FIELDS) {
    const message = validateField(field, form, now);
    if (message) errors[field] = message;
  }
  return { ok: Object.keys(errors).length === 0, errors };
}
