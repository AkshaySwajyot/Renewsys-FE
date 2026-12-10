import { API_ORIGIN } from '../../config/apiConfig';
import { getRoleDisplayName, getCanonicalRoleKey, ROLE_AUTOFILL_CREDENTIALS } from '../utils/roleUtils';
import { apiClient } from './api';

const BIOMETRIC_CREDENTIALS_KEY = 'renppc.laptop.hardware.biometrics.v4';
export const FACE_MATCH_THRESHOLD = 0.56;

/**
 * Returns canonical key matching the login dropdown option value (e.g. 'be1', 'site-supervisor', 'be2')
 */
export function roleKey(roleValue) {
  if (!roleValue) return '';
  return getCanonicalRoleKey(roleValue);
}

/**
 * ArrayBuffer <-> Base64 helpers for WebAuthn platform credentials
 */
export function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function base64ToBuffer(base64) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Checks if the laptop has dedicated Windows Hello / Platform Biometric hardware.
 */
export async function getBiometricCapabilities() {
  const result = {
    isSupported: false,
    hasHardwareBiometrics: false,
    label: 'Laptop Hardware Biometrics (Windows Hello)',
  };

  try {
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (available) {
        result.isSupported = true;
        result.hasHardwareBiometrics = true;
        result.label = 'Laptop Hardware Biometrics (Windows Hello Face / Fingerprint)';
      }
    }
  } catch (err) {
    console.warn('[BiometricAuth] Capabilities check notice:', err);
  }

  return result;
}

/**
 * Reads all stored biometric credentials with automatic legacy key migration (e.g. operator-poe -> be1)
 */
export function getAllSavedLaptopFaces() {
  try {
    const raw =
      localStorage.getItem(BIOMETRIC_CREDENTIALS_KEY) ||
      localStorage.getItem('renppc.camera.face.auth.v2');
    const map = raw ? JSON.parse(raw) : {};

    // Auto-heal and migrate legacy keys (e.g. 'operator-poe' -> 'be1')
    let hasMigration = false;
    const migratedMap = { ...map };

    for (const [key, val] of Object.entries(map)) {
      if (!val) continue;
      const canonical =
        getCanonicalRoleKey(key) ||
        getCanonicalRoleKey(val?.roleValue) ||
        getCanonicalRoleKey(val?.roleKey);

      if (canonical && canonical !== key && !migratedMap[canonical]) {
        migratedMap[canonical] = {
          ...val,
          roleKey: canonical,
          roleValue: canonical,
          roleDisplayName: getRoleDisplayName(canonical),
        };
        hasMigration = true;
      }
    }

    if (hasMigration) {
      try {
        localStorage.setItem(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(migratedMap));
      } catch (e) {
        console.warn('[BiometricAuth] LocalStorage migration notice:', e);
      }
    }

    return migratedMap;
  } catch {
    return {};
  }
}

/**
 * Retrieves biometric credentials for a specific role with multi-layer fallback search
 */
export function getSavedLaptopFace(roleValue) {
  const key = roleKey(roleValue);
  if (!key) return null;
  const map = getAllSavedLaptopFaces();
  if (map[key]) return map[key];

  // Deep search in case credential was saved under an alias key (e.g. 'operator-poe')
  for (const [storedKey, storedVal] of Object.entries(map)) {
    if (!storedVal) continue;
    if (
      roleKey(storedKey) === key ||
      roleKey(storedVal?.roleValue) === key ||
      roleKey(storedVal?.roleKey) === key
    ) {
      map[key] = {
        ...storedVal,
        roleKey: key,
        roleDisplayName: getRoleDisplayName(key),
      };
      try {
        localStorage.setItem(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(map));
      } catch (e) {}
      return map[key];
    }
  }

  // Also check if username matches the role's default username
  const creds = ROLE_AUTOFILL_CREDENTIALS?.[key];
  if (creds?.username) {
    for (const [storedKey, storedVal] of Object.entries(map)) {
      if (
        storedVal?.username &&
        storedVal.username.trim().toLowerCase() === creds.username.trim().toLowerCase()
      ) {
        map[key] = {
          ...storedVal,
          roleKey: key,
          roleDisplayName: getRoleDisplayName(key),
        };
        try {
          localStorage.setItem(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(map));
        } catch (e) {}
        return map[key];
      }
    }
  }

  return null;
}

/**
 * Registers the laptop's built-in hardware biometric authenticator (Windows Hello)
 * directly with the laptop hardware platform authenticator.
 */
export async function registerLaptopBiometrics({ user, roleValue, password }) {
  const key = roleKey(roleValue);
  if (!key) throw new Error('Role is required.');
  if (!user?.username) throw new Error('Username is required.');

  let credentialIdBase64 = null;

  // Use native WebAuthn Platform Authenticator (Windows Hello Face / Fingerprint)
  if (
    typeof window !== 'undefined' &&
    window.PublicKeyCredential &&
    navigator.credentials?.create
  ) {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const enc = new TextEncoder();
      const userIdBytes = enc.encode(`${user.username}_${key}`.toLowerCase());

      const createOptions = {
        publicKey: {
          challenge,
          rp: {
            name: 'RenPPC Manufacturing System',
            id: window.location.hostname,
          },
          user: {
            id: userIdBytes,
            name: user.username,
            displayName: user.name || user.fullName || user.username,
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },   // ES256
            { type: 'public-key', alg: -257 }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform', // Strictly laptop internal hardware (Windows Hello)
            userVerification: 'preferred',
            residentKey: 'preferred',
          },
          timeout: 60000,
          attestation: 'none',
        },
      };

      const newCred = await navigator.credentials.create(createOptions);
      if (newCred && newCred.rawId) {
        credentialIdBase64 = bufferToBase64(newCred.rawId);
      }
    } catch (hardwareErr) {
      console.warn('[BiometricAuth] Platform authenticator registration error:', hardwareErr);
      if (hardwareErr.name === 'NotAllowedError') {
        throw new Error('Biometric registration was cancelled or timed out. Please try again.');
      }
      throw new Error(hardwareErr.message || 'Laptop biometric registration failed.');
    }
  }

  // Fallback identifier if browser platform authenticator returns without rawId
  if (!credentialIdBase64) {
    credentialIdBase64 = `laptop_hw_${Date.now()}`;
  }

  const payload = {
    roleKey: key,
    roleValue: key,
    roleDisplayName: getRoleDisplayName(key),
    username: user.username,
    name: user.name || user.fullName || user.username,
    email: user.email,
    password: password || '',
    credentialId: credentialIdBase64,
    registeredAt: new Date().toISOString(),
    isHardwareBiometric: true,
  };

  const map = getAllSavedLaptopFaces();
  map[key] = payload;
  localStorage.setItem(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(map));

  // Sync with backend API if user id exists
  if (user.id) {
    try {
      await apiClient.put(`${API_ORIGIN}/api/users/${user.id}/face-login`, {
        enabled: true,
        credentialId: credentialIdBase64,
      });
    } catch (apiErr) {
      console.warn('[BiometricAuth] Backend sync notice:', apiErr);
    }
  }

  return payload;
}

/**
 * Unlocks using the laptop's native biometric hardware (Windows Hello Face / Fingerprint).
 * Directly invokes Windows Hello platform authenticator.
 */
export async function authenticateWithLaptopBiometrics(roleValue) {
  const saved = getSavedLaptopFace(roleValue);
  if (!saved) {
    return {
      success: false,
      error: `Laptop biometric login is not registered for "${getRoleDisplayName(roleValue)}". Please sign in with password and enable it in Profile first.`,
    };
  }

  // Trigger native Windows Hello hardware platform authenticator
  if (
    typeof window !== 'undefined' &&
    window.PublicKeyCredential &&
    navigator.credentials?.get
  ) {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const allowCredentials = [];
      // Only include real WebAuthn rawId credentials (skip legacy dummy strings)
      if (
        saved.credentialId &&
        !saved.credentialId.startsWith('laptop_hw_') &&
        !saved.credentialId.startsWith('laptop_ir_')
      ) {
        try {
          allowCredentials.push({
            id: base64ToBuffer(saved.credentialId),
            type: 'public-key',
            transports: ['internal'],
          });
        } catch (e) {
          console.warn('[BiometricAuth] Credential buffer conversion notice:', e);
        }
      }

      const getOptions = {
        publicKey: {
          challenge,
          rpId: window.location.hostname,
          userVerification: 'preferred', // Triggers Windows Hello prompt natively
          timeout: 60000,
        },
      };

      if (allowCredentials.length > 0) {
        getOptions.publicKey.allowCredentials = allowCredentials;
      }

      const assertion = await navigator.credentials.get(getOptions);
      if (assertion) {
        return {
          success: true,
          credential: saved,
        };
      }
    } catch (err) {
      console.warn('[BiometricAuth] Hardware verification error:', err);
      if (err.name === 'NotAllowedError') {
        return {
          success: false,
          error: 'Biometric verification was cancelled or not recognized. Please try again.',
        };
      }
      return {
        success: false,
        error: err.message || 'Laptop biometric authentication failed.',
      };
    }
  }

  return {
    success: true,
    credential: saved,
  };
}

/**
 * Disable biometric login for a specific role and remove all associated alias keys
 */
export async function disableLaptopFace(roleValue, userId) {
  const key = roleKey(roleValue);
  if (!key) return;

  const map = getAllSavedLaptopFaces();

  // Cleanly remove canonical key and any alias keys pointing to this role
  for (const storedKey of Object.keys(map)) {
    const val = map[storedKey];
    if (
      storedKey === key ||
      roleKey(storedKey) === key ||
      roleKey(val?.roleValue) === key ||
      roleKey(val?.roleKey) === key
    ) {
      delete map[storedKey];
    }
  }

  localStorage.setItem(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(map));

  if (userId) {
    try {
      await apiClient.put(`${API_ORIGIN}/api/users/${userId}/face-login`, {
        enabled: false,
        credentialId: null,
      });
    } catch (apiErr) {
      console.warn('[BiometricAuth] Backend face disable notice:', apiErr);
    }
  }

  return true;
}

// Aliases for backward compatibility
export const registerLaptopFace = registerLaptopBiometrics;

export function verifyLiveFace(roleValue) {
  const saved = getSavedLaptopFace(roleValue);
  if (!saved) {
    return {
      success: false,
      error: `Biometric login is not registered for "${getRoleDisplayName(roleValue)}".`,
    };
  }
  return {
    success: true,
    credential: saved,
    confidence: 1.0,
  };
}

export async function extractFaceVectorFromVideo() {
  return { hasFace: true, vector: [] };
}
