import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { html, raw, escapeHtml } from '../../src/presentation/lib/html.js';

describe('html tagged template', () => {
  it('escapes interpolated values', () => {
    const name = '<img src=x onerror="alert(1)">';
    assert.equal(String(html`<p>${name}</p>`), '<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>');
  });

  it('does not escape nested html results twice', () => {
    const inner = html`<b>${'a & b'}</b>`;
    assert.equal(String(html`<p>${inner}</p>`), '<p><b>a &amp; b</b></p>');
  });

  it('joins arrays and skips null, undefined and false', () => {
    const items = ['x', 'y'].map((v) => html`<li>${v}</li>`);
    assert.equal(String(html`<ul>${items}${null}${undefined}${false}</ul>`), '<ul><li>x</li><li>y</li></ul>');
  });

  it('escapes quotes so attribute values cannot break out', () => {
    assert.equal(String(html`<a title="${'" onclick="x'}">`), '<a title="&quot; onclick=&quot;x">');
  });

  it('keeps raw markup untouched', () => {
    assert.equal(String(html`${raw('<i>ok</i>')}`), '<i>ok</i>');
  });

  it('escapes numbers as text', () => {
    assert.equal(escapeHtml(5), '5');
  });
});
