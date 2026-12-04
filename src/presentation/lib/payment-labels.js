/** Names of the simulated payment methods (RF-39). */
export const PAYMENT_LABELS = Object.freeze({ visa: 'Visa', mastercard: 'Mastercard', paypal: 'PayPal', qr: 'QR' });

/** @param {string} method */
export const paymentLabel = (method) => PAYMENT_LABELS[method] ?? method;
