import { digest, getRandomValues, randomUUID } from 'expo-crypto';

// React Native no trae `crypto`. Sin él, Supabase protegería los enlaces de los correos con Math.random.
globalThis.crypto ??= { getRandomValues, randomUUID, subtle: { digest } } as unknown as Crypto;
