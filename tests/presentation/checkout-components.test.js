import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkoutForm } from '../../src/presentation/components/checkout-form.js';
import { orderItems, orderTotals } from '../../src/presentation/components/order-items.js';

describe('checkoutForm', () => {
  const markup = String(checkoutForm());

  it('has the five delivery fields, the four methods and the card fields', () => {
    for (const name of ['fullName', 'phone', 'email', 'city', 'address', 'cardNumber', 'expiry', 'cvv']) assert.match(markup, new RegExp(`name="${name}"`));
    for (const method of ['visa', 'mastercard', 'paypal', 'qr']) assert.match(markup, new RegExp(`name="method" value="${method}"`));
  });

  it('links every input to its error and hides the CVV (RF-38)', () => {
    assert.match(markup, /name="cvv" type="password"|type="password" autocomplete="cc-csc"/);
    for (const name of ['fullName', 'phone', 'email', 'cardNumber', 'expiry', 'cvv']) assert.match(markup, new RegExp(`aria-describedby="err-${name}"`));
  });

  it('shows the card panel first, PayPal and QR hidden, and the no-storage notice (RUI-03, RF-39)', () => {
    assert.match(markup, /data-pay-panel="card">/);
    assert.match(markup, /data-pay-panel="paypal" hidden/);
    assert.match(markup, /data-pay-panel="qr" hidden/);
    assert.match(markup, /No guardamos datos de tarjeta/);
    assert.match(markup, /Compra simulada/);
  });

  it('uses no inline styles or handlers (CSP)', () => {
    assert.doesNotMatch(markup, /\sstyle=|\son[a-z]+=/);
  });
});

describe('order markup', () => {
  const items = [
    { type: 'product', refId: 'a', name: 'Mouse <b>', qty: 2, lineTotal: 600 },
    { type: 'build', refId: 'bld-1', name: 'Mi PC', qty: 1, lineTotal: 4780, components: [{ name: 'CPU', finalPrice: 1125 }, { name: 'RAM', finalPrice: 400 }] },
  ];

  it('lists lines with escaped names and expandable components for bundles', () => {
    const markup = String(orderItems(items));
    assert.match(markup, /Mouse &lt;b&gt;/);
    assert.match(markup, /Bs 600,00/);
    assert.match(markup, /Ver componentes \(2\)/);
    assert.equal((markup.match(/<details/g) ?? []).length, 1);
  });

  it('shows discount, coupon and shipping rows only when they apply', () => {
    const plain = String(orderTotals({ totals: { subtotal: 100, productDiscounts: 0, promoDiscount: 0, shipping: 35, total: 135 }, promo: null }));
    assert.doesNotMatch(plain, /Descuentos|Cupón/);
    assert.match(plain, /Bs 35,00/);
    const full = String(orderTotals({ totals: { subtotal: 100, productDiscounts: 10, promoDiscount: 9, shipping: 0, total: 81 }, promo: { code: 'BIENVENIDO10' } }));
    assert.match(full, /−Bs 10,00/);
    assert.match(full, /BIENVENIDO10/);
    assert.match(full, /Gratis/);
  });
});
