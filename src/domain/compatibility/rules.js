/**
 * Compatibility rules (REQUERIMIENTOS §5). The rules are data (`data/compatibility.json`); this module holds
 * one evaluator per rule `type`: `equals`, `lte`, `includes`, `countLte` and `power`.
 *
 * Expressions in a rule: `slot.field` (reads `product.compat[field]`), `slot[field=value]` (number of chosen
 * units that match, for the multiple `storage` slot), `settings.a.b` and sums joined by `+`.
 * A rule whose slots are not chosen yet is not applicable: it returns `null`.
 *
 * @typedef {{ components: Record<string, any>, settings: any }} RuleContext `components[slot]` is a product, `null`, or an array of products for `storage`.
 * @typedef {{ ruleId: string, ok: boolean, left: unknown, right: unknown, slots: string[], message: string }} RuleResult
 */

/** @param {string} expression */
function parseTerm(expression) {
  const term = expression.trim();
  const filter = term.match(/^(\w+)\[(\w+)=(\w+)\]$/);
  if (filter) return { kind: 'count', slot: filter[1], field: filter[2], value: filter[3] };
  const [head, ...rest] = term.split('.');
  if (head === 'settings') return { kind: 'setting', path: rest };
  return { kind: 'field', slot: head, field: rest[0] };
}

const termsOf = (expression) => expression.split('+').map(parseTerm);

/**
 * Slots a rule talks about, without `settings`.
 * @param {{ left: string, right: string }} rule
 * @returns {string[]}
 */
export function ruleSlots(rule) {
  const slots = new Set();
  for (const term of [...termsOf(rule.left), ...termsOf(rule.right)]) if (term.slot) slots.add(term.slot);
  return [...slots];
}

/** @returns {{ value: unknown } | null} `null` when the term cannot be read yet. */
function readTerm(term, { components, settings }) {
  if (term.kind === 'setting') {
    const value = term.path.reduce((node, key) => node?.[key], settings);
    return value === undefined ? null : { value };
  }
  const chosen = components[term.slot];
  if (term.kind === 'count') {
    if (!Array.isArray(chosen)) return null;
    return { value: chosen.filter((product) => String(product.compat?.[term.field]) === term.value).length };
  }
  if (!chosen || Array.isArray(chosen)) return null;
  const value = chosen.compat?.[term.field];
  return value === undefined || value === null ? null : { value };
}

const show = (value) => (Array.isArray(value) ? value.join(', ') : String(value));
const fill = (template, left, right) => template.replace('{left}', show(left)).replace('{right}', show(right));

/** Sum of the readable terms; slots that are not chosen count as 0 (for example, no GPU). `null` if no slot is chosen. */
function sumTerms(expression, context) {
  const terms = termsOf(expression);
  const read = terms.map((term) => ({ term, read: readTerm(term, context) }));
  if (!read.some((entry) => entry.term.slot && entry.read)) return null;
  return read.reduce((total, entry) => total + (entry.read ? Number(entry.read.value) : 0), 0);
}

/** @type {Record<string, (rule: any, context: RuleContext) => { ok: boolean, left: unknown, right: unknown } | null>} */
const EVALUATORS = {
  equals(rule, context) {
    const left = readTerm(parseTerm(rule.left), context);
    const right = readTerm(parseTerm(rule.right), context);
    return left && right ? { ok: left.value === right.value, left: left.value, right: right.value } : null;
  },
  lte(rule, context) {
    const left = readTerm(parseTerm(rule.left), context);
    const right = readTerm(parseTerm(rule.right), context);
    return left && right ? { ok: Number(left.value) <= Number(right.value), left: left.value, right: right.value } : null;
  },
  includes(rule, context) {
    const left = readTerm(parseTerm(rule.left), context);
    const right = readTerm(parseTerm(rule.right), context);
    return left && right && Array.isArray(left.value)
      ? { ok: left.value.includes(right.value), left: left.value, right: right.value }
      : null;
  },
  countLte(rule, context) {
    const left = readTerm(parseTerm(rule.left), context);
    const right = readTerm(parseTerm(rule.right), context);
    return left && right ? { ok: Number(left.value) <= Number(right.value), left: left.value, right: right.value } : null;
  },
  /** The power supply must cover the estimated draw plus the safety margin of `settings.power.marginPercent`. */
  power(rule, context) {
    const sum = sumTerms(rule.left, context);
    const right = readTerm(parseTerm(rule.right), context);
    if (sum === null || !right) return null;
    const required = Math.ceil(sum * (1 + context.settings.power.marginPercent / 100));
    return { ok: Number(right.value) >= required, left: required, right: right.value };
  },
};

/**
 * Evaluates one rule.
 * @param {{ id: string, type: string, left: string, right: string, message: string }} rule
 * @param {RuleContext} context
 * @returns {RuleResult | null} `null` when the rule does not apply yet.
 */
export function evaluateRule(rule, context) {
  const evaluate = EVALUATORS[rule.type];
  if (!evaluate) throw new Error(`Unknown compatibility rule type: ${rule.type}`);
  const result = evaluate(rule, context);
  if (!result) return null;
  return { ruleId: rule.id, ok: result.ok, left: result.left, right: result.right, slots: ruleSlots(rule), message: fill(rule.message, result.left, result.right) };
}
