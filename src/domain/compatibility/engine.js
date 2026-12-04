import { evaluateRule } from './rules.js';

/**
 * Failing rules of a whole build (RF-20).
 * @param {import('./rules.js').RuleContext} context
 * @param {any[]} rules
 * @returns {import('./rules.js').RuleResult[]}
 */
export function checkBuild(context, rules) {
  return rules.map((rule) => evaluateRule(rule, context)).filter((result) => result && !result.ok);
}

/**
 * Why a product cannot be chosen for a slot (RF-19). Only the **previous** steps count, so changing an early
 * component stays possible and marks the later ones as invalid instead (RF-21). For `storage` the units
 * already chosen count too, because the M.2 and SATA limits apply to the total.
 * @param {{ components: Record<string, any>, settings: any, rules: any[], slot: string, product: any, stepOf: Record<string, number> }} input
 * @returns {import('./rules.js').RuleResult[]}
 */
export function candidateIssues({ components, settings, rules, slot, product, stepOf }) {
  const visible = {};
  for (const [key, value] of Object.entries(components)) {
    if (stepOf[key] !== undefined && stepOf[key] < stepOf[slot]) visible[key] = value;
  }
  visible[slot] = Array.isArray(components[slot])
    ? [...components[slot].filter((unit) => unit.id !== product.id), product]
    : product;
  return checkBuild({ components: visible, settings }, rules).filter((issue) => issue.slots.includes(slot));
}

/**
 * Slots that need a replacement (RF-21): in every failing rule the dependant is the slot of the latest step.
 * @param {import('./rules.js').RuleResult[]} issues
 * @param {Record<string, number>} stepOf
 * @returns {Map<string, string[]>} Slot → messages.
 */
export function invalidSlots(issues, stepOf) {
  const invalid = new Map();
  for (const issue of issues) {
    const dependant = [...issue.slots].sort((a, b) => stepOf[b] - stepOf[a])[0];
    invalid.set(dependant, [...(invalid.get(dependant) ?? []), issue.message]);
  }
  return invalid;
}
