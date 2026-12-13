// The name someone last ordered with, kept on their own device so they don't
// have to type it again. It's never sent anywhere until they order.

const KEY = 'pi3d-order-name';

export function rememberedName(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function rememberName(name: string) {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // Private browsing: they'll just type it again next time
  }
}
