import * as Crypto from 'expo-crypto';

/**
 * Generates a client-side UUID v4.
 * Accepts an optional generator for pure unit tests if needed,
 * otherwise uses expo-crypto.
 */
export function generateUuid(): string {
  return Crypto.randomUUID();
}
