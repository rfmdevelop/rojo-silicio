import { announce } from './dom.js';

const DEFAULT_MS = 5000;
const ACTION_MS = 6000;

/** @returns {import('sweetalert2').default | undefined} */
function getSwal() {
  return /** @type {any} */ (globalThis).Swal;
}

const CLASSES = {
  confirmButton: 'app-swal-confirm',
  cancelButton: 'app-swal-cancel',
};

/**
 * Shows a non-blocking toast (RUI-10). Error toasts with an action stay until dismissed.
 * @param {{ type?: 'success' | 'warning' | 'error' | 'info', message: string, actionLabel?: string, onAction?: () => void }} options
 * @returns {Promise<void>}
 */
export async function toast({ type = 'info', message, actionLabel, onAction }) {
  const Swal = getSwal();
  if (!Swal) {
    console.warn('SweetAlert2 is not loaded; announcing the message instead.', message);
    announce(message);
    return;
  }
  const hasAction = Boolean(actionLabel);
  const result = await Swal.fire({
    toast: true,
    position: 'bottom-end',
    icon: type,
    titleText: message,
    showConfirmButton: hasAction,
    confirmButtonText: actionLabel,
    showCloseButton: true,
    timer: type === 'error' && hasAction ? undefined : hasAction ? ACTION_MS : DEFAULT_MS,
    timerProgressBar: true,
    customClass: { ...CLASSES, popup: `app-toast app-toast--${type}` },
    didOpen: (popup) => {
      popup.addEventListener('mouseenter', Swal.stopTimer);
      popup.addEventListener('mouseleave', Swal.resumeTimer);
    },
  });
  if (result.isConfirmed && onAction) onAction();
}

/**
 * Asks for confirmation before a destructive action that has no "Deshacer".
 * @param {{ title: string, text?: string, confirmText?: string, cancelText?: string }} options
 * @returns {Promise<boolean>}
 */
export async function confirm({ title, text, confirmText = 'Confirmar', cancelText = 'Cancelar' }) {
  const Swal = getSwal();
  if (!Swal) return globalThis.confirm(`${title}${text ? `\n${text}` : ''}`);
  const result = await Swal.fire({
    icon: 'warning',
    titleText: title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    customClass: CLASSES,
  });
  return result.isConfirmed;
}

/**
 * Shows a blocking error dialog for problems that need the user's attention.
 * @param {{ title: string, text?: string }} options
 * @returns {Promise<void>}
 */
export async function errorDialog({ title, text }) {
  const Swal = getSwal();
  if (!Swal) {
    announce(`${title}. ${text ?? ''}`);
    return;
  }
  await Swal.fire({
    icon: 'error',
    titleText: title,
    text,
    confirmButtonText: 'Entendido',
    buttonsStyling: false,
    customClass: CLASSES,
  });
}

/**
 * Asks for an amount in Bs (for example the budget). Resolves to the number, or `null` if cancelled.
 * @param {{ title: string, label: string, value?: number | null, confirmText?: string }} options
 * @returns {Promise<number | null>}
 */
export async function askAmount({ title, label, value = null, confirmText = 'Guardar' }) {
  const Swal = getSwal();
  if (!Swal) {
    const answer = globalThis.prompt(`${title}\n${label}`, value === null ? '' : String(value));
    const parsed = Number(String(answer ?? '').replace(',', '.'));
    return answer !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  const result = await Swal.fire({
    titleText: title,
    input: 'number',
    inputLabel: label,
    inputValue: value ?? '',
    inputAttributes: { min: '1', step: '1', inputmode: 'numeric' },
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    buttonsStyling: false,
    customClass: CLASSES,
    inputValidator: (input) => (Number(input) > 0 ? undefined : 'Escribe un monto mayor que cero.'),
  });
  return result.isConfirmed ? Number(result.value) : null;
}

/**
 * Asks for a name (for example to save a build). With `allowCopy` the dialog also offers
 * "Guardar como nueva". Resolves to `{ name, asCopy }`, or `null` if cancelled.
 * @param {{ title: string, label: string, value?: string, confirmText?: string, allowCopy?: boolean, validate: (value: string) => string | undefined }} options
 * @returns {Promise<{ name: string, asCopy: boolean } | null>}
 */
export async function askName({ title, label, value = '', confirmText = 'Guardar', allowCopy = false, validate }) {
  const Swal = getSwal();
  if (!Swal) {
    const answer = globalThis.prompt(`${title}\n${label}`, value);
    return answer !== null && validate(answer) === undefined ? { name: answer, asCopy: false } : null;
  }
  const result = await Swal.fire({
    titleText: title,
    input: 'text',
    inputLabel: label,
    inputValue: value,
    inputAttributes: { maxlength: '60', autocomplete: 'off' },
    showCancelButton: true,
    showDenyButton: allowCopy,
    confirmButtonText: confirmText,
    denyButtonText: 'Guardar como nueva',
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    buttonsStyling: false,
    returnInputValueOnDeny: true,
    customClass: { ...CLASSES, denyButton: 'app-swal-cancel' },
    preDeny: (input) => {
      const message = validate(String(input ?? ''));
      if (message) {
        Swal.showValidationMessage(message);
        return false;
      }
      return input;
    },
    inputValidator: validate,
  });
  if (result.isConfirmed) return { name: String(result.value), asCopy: false };
  if (result.isDenied) return { name: String(result.value), asCopy: true };
  return null;
}
