import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom does not implement <dialog> modality; give it the minimum the app needs.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}
// Server tests run without a browser environment.
const inBrowser = typeof window !== 'undefined';
if (inBrowser) window.scrollTo = (() => {}) as typeof window.scrollTo;

afterEach(() => {
  if (!inBrowser) return;
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
