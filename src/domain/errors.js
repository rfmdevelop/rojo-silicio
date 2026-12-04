/** Business rule violation (stock, promo code, compatibility). `message` is Spanish, for the user. */
export class DomainError extends Error {
  /**
   * @param {string} code Stable identifier for code and tests.
   * @param {string} message User-facing message in Spanish.
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.details = details;
  }
}

/** Invalid form input. `errors` maps a field name to its Spanish message. */
export class ValidationError extends Error {
  /** @param {Record<string, string>} errors */
  constructor(errors) {
    super('Hay campos con errores.');
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

/** A data file could not be loaded or has an unexpected shape (RT-08). */
export class DataLoadError extends Error {
  /**
   * @param {{ fileName: string, code: 'network' | 'http' | 'malformed' | 'invalid', message: string, cause?: unknown }} options
   */
  constructor({ fileName, code, message, cause }) {
    super(message, { cause });
    this.name = 'DataLoadError';
    this.fileName = fileName;
    this.code = code;
  }
}

/** LocalStorage could not be written (RNF-05). */
export class StorageError extends Error {
  /**
   * @param {'quota' | 'unavailable'} code
   * @param {string} message User-facing message in Spanish.
   * @param {unknown} [cause]
   */
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = 'StorageError';
    this.code = code;
  }
}
