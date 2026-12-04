import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateCheckout, validateField } from '../../src/domain/checkout-validation.js';

const now = new Date(2026, 11, 3);
const valid = { fullName: 'Ana Pérez', phone: '70123456', email: 'ana@ejemplo.com', city: 'La Paz', address: 'Av. Arce 1', method: 'visa', cardNumber: '4111 1111 1111 1111', expiry: '12/27', cvv: '123' };

describe('checkout validation (RF-38)', () => {
  it('accepts a complete form', () => {
    assert.deepEqual(validateCheckout(valid, now), { ok: true, errors: {} });
  });

  it('requires the delivery fields with the Spanish message', () => {
    const { errors } = validateCheckout({ ...valid, fullName: ' ', city: '', address: '' }, now);
    assert.deepEqual(Object.keys(errors), ['fullName', 'city', 'address']);
    assert.equal(errors.fullName, 'Este campo es obligatorio.');
  });

  it('checks the email format', () => {
    for (const bad of ['ana', 'ana@', 'ana@x', 'a na@x.com']) assert.match(validateField('email', { email: bad }, now), /correo válido/);
    assert.equal(validateField('email', { email: 'a@b.co' }, now), null);
  });

  it('needs exactly 8 digits in the phone', () => {
    for (const bad of ['7012345', '701234567', '7012-3456', 'abcdefgh']) assert.equal(validateField('phone', { phone: bad }, now), 'El teléfono debe tener 8 dígitos.');
    assert.equal(validateField('phone', { phone: '70123456' }, now), null);
  });

  it('needs 16 digits in the card, with or without spaces', () => {
    assert.equal(validateField('cardNumber', { ...valid, cardNumber: '4111 1111 1111 111' }, now), 'La tarjeta debe tener 16 dígitos.');
    assert.equal(validateField('cardNumber', { ...valid, cardNumber: '4111111111111111' }, now), null);
  });

  it('needs a future expiry: valid through the end of its month', () => {
    const at = (expiry) => validateField('expiry', { ...valid, expiry }, now);
    assert.equal(at('11/26'), 'La fecha de expiración debe ser futura.');
    assert.equal(at('12/26'), null);
    assert.equal(at('01/27'), null);
    assert.match(at('13/27'), /MM\/AA/);
    assert.match(at('1227'), /MM\/AA/);
  });

  it('needs a CVV of 3 or 4 digits', () => {
    for (const bad of ['12', '12345', 'abc']) assert.equal(validateField('cvv', { ...valid, cvv: bad }, now), 'El CVV debe tener 3 o 4 dígitos.');
    assert.equal(validateField('cvv', { ...valid, cvv: '1234' }, now), null);
  });

  it('does not ask for card fields with PayPal or QR (RUI-03)', () => {
    for (const method of ['paypal', 'qr']) {
      assert.deepEqual(validateCheckout({ ...valid, method, cardNumber: '', expiry: '', cvv: '' }, now), { ok: true, errors: {} });
    }
    assert.equal(validateCheckout({ ...valid, method: 'visa', cardNumber: '', expiry: '', cvv: '' }, now).ok, false);
    assert.equal(validateCheckout({ ...valid, method: 'mastercard' }, now).ok, true);
  });

  it('requires a known payment method', () => {
    assert.equal(validateField('method', { method: '' }, now), 'Elige un método de pago.');
    assert.equal(validateField('method', { method: 'cash' }, now), 'Elige un método de pago.');
  });
});
