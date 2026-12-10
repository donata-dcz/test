export const PASSWORD_MIN_LENGTH = 12

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

const SPECIAL = /[^\p{L}\p{N}\s]/u

export function passwordCriteria(password: string) {
  return {
    length: password.length >= PASSWORD_MIN_LENGTH,
    digit: /\d/.test(password),
    special: SPECIAL.test(password),
  }
}

export function isStrongPassword(password: string): boolean {
  return Object.values(passwordCriteria(password)).every(Boolean)
}

export function readHashToken(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get('token')
}

export function clearHashToken(): void {
  if (window.location.hash)
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
}

export function focusFirstInvalid(form: HTMLFormElement | null): void {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
}
