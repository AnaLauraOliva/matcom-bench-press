// Registra los matchers de jest-dom (`toBeInTheDocument`, etc.) para todas las
// pruebas. Vitest ejecuta este archivo antes de cada archivo de test.
import '@testing-library/jest-dom/vitest'

// jsdom no implementa la API de <dialog>; los modales usan showModal y close.
// El polyfill solo refleja el atributo `open`, suficiente para las pruebas.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
}

if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
}
