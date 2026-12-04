import { toast } from '../lib/notify.js';

/** @param {string} message */
export const toastSuccess = (message) => toast({ type: 'success', message });

/** @param {string} message */
export const toastInfo = (message) => toast({ type: 'info', message });

/** @param {string} message */
export const toastWarning = (message) => toast({ type: 'warning', message });

/** @param {string} message */
export const toastError = (message) => toast({ type: 'error', message });

/**
 * Toast with a "Deshacer" action, shown for 6 seconds instead of a confirmation dialog (PROTOTIPADO §2).
 * @param {string} message
 * @param {() => void} onUndo
 */
export const toastUndo = (message, onUndo) =>
  toast({ type: 'info', message, actionLabel: 'Deshacer', onAction: onUndo });
