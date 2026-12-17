export function notify(message: string, error = false) {
  window.dispatchEvent(new CustomEvent('alt-toast', { detail: { message, error } }))
}
