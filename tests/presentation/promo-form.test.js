import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { promoForm, promoMessage } from '../../src/presentation/components/promo-form.js';
import { totalsBox } from '../../src/presentation/components/totals-box.js';

const totals = (over = {}) => ({
  subtotalCents: 100000, productDiscountsCents: 10000, promoDiscountCents: 0, shippingCents: 3500, freeShipping: false,
  freeShippingMissingCents: 110000, afterProductDiscountsCents: 90000, totalCents: 93500, ...over,
});

describe('promo messages', () => {
  it('explains every rejection in Spanish', () => {
    assert.match(promoMessage({ reason: 'expired', code: 'X', validUntil: '2025-11-30' }), /venció el 30\/11\/2025/);
    assert.match(promoMessage({ reason: 'not-yet', code: 'X', validFrom: '2027-12-01' }), /desde el 01\/12\/2027/);
    assert.match(promoMessage({ reason: 'minimum', code: 'X', minCents: 100000, missingCents: 14000 }), /mínima de Bs 1\.000,00; te faltan Bs 140,00/);
    assert.match(promoMessage({ reason: 'unknown', code: 'ZZ' }), /no existe/);
    assert.match(promoMessage({ reason: 'empty', code: '' }), /Escribe/);
  });
});

describe('promoForm', () => {
  it('shows an applied code as a chip with a remove button', () => {
    const markup = String(promoForm({ promo: { code: 'ARMATUPC', applied: true } }));
    assert.match(markup, /promo-chip"/);
    assert.match(markup, /data-promo-remove/);
  });

  it('marks a stored code that stopped applying and shows the cause', () => {
    const markup = String(promoForm({ promo: { code: 'ARMATUPC', applied: false, rejection: { reason: 'minimum', code: 'ARMATUPC', minCents: 800000, missingCents: 100 } } }));
    assert.match(markup, /is-rejected/);
    assert.match(markup, /ya no aplica/);
  });

  it('shows the error of the last attempt on the input', () => {
    const markup = String(promoForm({ promo: null, error: 'El código ZZ no existe.' }));
    assert.match(markup, /aria-invalid="true"/);
    assert.match(markup, /no existe/);
  });
});

describe('totalsBox', () => {
  it('lists discounts, shipping and the progress to free shipping', () => {
    const markup = String(totalsBox(totals(), { promoCode: null, itemCount: 2, freeFromCents: 200000 }));
    assert.match(markup, /Descuentos/);
    assert.match(markup, /<progress/);
    assert.match(markup, /Te faltan Bs 1\.100,00 para envío gratis/);
  });

  it('shows the code line and free shipping when reached', () => {
    const markup = String(totalsBox(totals({ promoDiscountCents: 5000, freeShipping: true, shippingCents: 0, freeShippingMissingCents: 0 }), { promoCode: 'ARMATUPC', itemCount: 1, freeFromCents: 200000 }));
    assert.match(markup, /Cupón/);
    assert.match(markup, /Gratis/);
    assert.match(markup, /¡Envío gratis!/);
    assert.doesNotMatch(markup, /<progress/);
  });
});
