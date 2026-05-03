/**
 * Utilitaires de stockage local sécurisés
 * Wrapper autour de localStorage/sessionStorage
 */

const STORAGE_PREFIX = 'sugu_';

/**
 * Stocke une valeur dans localStorage
 */
export function setLocalStorage<T>(key: string, value: T): void {
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(`${STORAGE_PREFIX}${key}`, serialized);
  } catch (error) {
    console.error(`Error saving to localStorage [${key}]:`, error);
  }
}

/**
 * Récupère une valeur de localStorage
 */
export function getLocalStorage<T>(key: string, defaultValue: T): T {
  try {
    const serialized = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (serialized === null) return defaultValue;
    return JSON.parse(serialized) as T;
  } catch (error) {
    console.error(`Error reading from localStorage [${key}]:`, error);
    return defaultValue;
  }
}

/**
 * Supprime une valeur de localStorage
 */
export function removeLocalStorage(key: string): void {
  try {
    localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
  } catch (error) {
    console.error(`Error removing from localStorage [${key}]:`, error);
  }
}

/**
 * Stocke une valeur dans sessionStorage
 */
export function setSessionStorage<T>(key: string, value: T): void {
  try {
    const serialized = JSON.stringify(value);
    sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, serialized);
  } catch (error) {
    console.error(`Error saving to sessionStorage [${key}]:`, error);
  }
}

/**
 * Récupère une valeur de sessionStorage
 */
export function getSessionStorage<T>(key: string, defaultValue: T): T {
  try {
    const serialized = sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (serialized === null) return defaultValue;
    return JSON.parse(serialized) as T;
  } catch (error) {
    console.error(`Error reading from sessionStorage [${key}]:`, error);
    return defaultValue;
  }
}

/**
 * Supprime une valeur de sessionStorage
 */
export function removeSessionStorage(key: string): void {
  try {
    sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`);
  } catch (error) {
    console.error(`Error removing from sessionStorage [${key}]:`, error);
  }
}

/**
 * Stocke un token de manière sécurisée (avec fallback)
 */
export function setSecureToken(token: string, remember: boolean = false): void {
  try {
    // Essayer d'utiliser les cookies d'abord (non implémenté ici, géré par auth.service)
    // Fallback sur localStorage ou sessionStorage
    if (remember) {
      setLocalStorage('auth_token', token);
    } else {
      setSessionStorage('auth_token', token);
    }
  } catch (error) {
    console.error('Error saving secure token:', error);
  }
}

/**
 * Récupère le token sécurisé
 */
export function getSecureToken(): string | null {
  // Priorité à sessionStorage (session), puis localStorage (remember me)
  const sessionToken = getSessionStorage<string | null>('auth_token', null);
  if (sessionToken) return sessionToken;

  return getLocalStorage<string | null>('auth_token', null);
}

/**
 * Supprime tous les tokens
 */
export function clearSecureTokens(): void {
  removeLocalStorage('auth_token');
  removeLocalStorage('refresh_token');
  removeSessionStorage('auth_token');
  removeSessionStorage('refresh_token');
}

/**
 * Stocke des préférences utilisateur
 */
export function setUserPreferences(preferences: Record<string, unknown>): void {
  setLocalStorage('user_preferences', preferences);
}

/**
 * Récupère les préférences utilisateur
 */
export function getUserPreferences(): Record<string, unknown> {
  return getLocalStorage('user_preferences', {});
}

/**
 * Vérifie si le stockage est disponible
 */
export function isStorageAvailable(): boolean {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Efface toutes les données de l'application
 */
export function clearAllAppStorage(): void {
  try {
    // Supprimer uniquement les clés avec notre préfixe
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        localStorage.removeItem(key);
      }
    }

    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch (error) {
    console.error('Error clearing app storage:', error);
  }
}
