/**
 * Deletes a saved build and returns its record so "Deshacer" can put it back (RF-24).
 * @param {{ builds: import('../ports.js').BuildRepository }} deps
 */
export function makeDeleteBuild({ builds }) {
  /** @param {string} id */
  return function deleteBuild(id) {
    const record = builds.get(id);
    if (record) builds.remove(id);
    return record;
  };
}

/** @param {{ builds: import('../ports.js').BuildRepository }} deps */
export function makeRestoreBuild({ builds }) {
  /** @param {any} record Record returned by `deleteBuild`. */
  return function restoreBuild(record) {
    builds.save(record);
  };
}
