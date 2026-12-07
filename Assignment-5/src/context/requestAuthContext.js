import { AsyncLocalStorage } from "node:async_hooks";

const authStorage = new AsyncLocalStorage();

/**
 * Runs an async operation with per-request expense write authorization state.
 *
 * @template T
 * @param {boolean} allowExpenseWrite
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export function runWithWriteAuthorization(allowExpenseWrite, fn) {
  return authStorage.run({ allowExpenseWrite: allowExpenseWrite === true }, fn);
}

/**
 * Checks whether the current request explicitly authorized in-memory expense writes.
 *
 * @returns {boolean}
 */
export function isWriteAuthorized() {
  return authStorage.getStore()?.allowExpenseWrite === true;
}
