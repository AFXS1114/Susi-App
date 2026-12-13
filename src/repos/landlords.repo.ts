import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from '@react-native-firebase/firestore';
import type { Firestore, Timestamp } from '@react-native-firebase/firestore';

import type { Result, AppError, LandlordSettings } from '../contracts/entities';
import { initializeFirebase } from '../services/firebase';

export interface LandlordsRepo {
  ensureLandlordDoc(
    uid: string
  ): Promise<Result<{ settings: LandlordSettings; createdAt: Timestamp }>>;
  updateSettings(uid: string, settings: Partial<LandlordSettings>): Promise<Result<void>>;
}

export class LandlordsRepoImpl implements LandlordsRepo {
  private db: Firestore;

  constructor() {
    const services = initializeFirebase();
    this.db = services.firestore;
  }

  async ensureLandlordDoc(
    uid: string
  ): Promise<Result<{ settings: LandlordSettings; createdAt: Timestamp }>> {
    try {
      const landlordRef = doc(this.db, 'landlords', uid);
      const landlordSnap = await getDoc(landlordRef);
      if (landlordSnap.exists()) {
        const data = landlordSnap.data();
        return {
          data: {
            settings: data?.settings as LandlordSettings,
            createdAt: data?.createdAt as Timestamp,
          },
          error: null,
        };
      }

      // Idempotent create. The Security Rules pin createdAt to request.time,
      // so it must be a server timestamp, never a client Date.
      await setDoc(landlordRef, {
        createdAt: serverTimestamp(),
        settings: {
          electricityRateCentavos: 1250,
          waterRateCentavos: 3000,
          language: 'en',
        },
      });

      // Re-fetch to return a consistent shape (the pending snapshot's
      // serverTimestamp() placeholder would not resolve to a value yet).
      const createdSnap = await getDoc(landlordRef);
      const createdData = createdSnap.data();
      if (!createdData) {
        return {
          data: null,
          error: { code: 'unknown', message: 'Failed to create landlord document.' },
        };
      }
      return {
        data: {
          settings: createdData.settings as LandlordSettings,
          createdAt: createdData.createdAt as Timestamp,
        },
        error: null,
      };
    } catch (error: unknown) {
      return {
        data: null,
        error: mapFirestoreError(error),
      };
    }
  }

  async updateSettings(uid: string, settings: Partial<LandlordSettings>): Promise<Result<void>> {
    try {
      const landlordRef = doc(this.db, 'landlords', uid);
      await updateDoc(landlordRef, { settings });
      return { data: undefined, error: null };
    } catch (error: unknown) {
      return {
        data: null,
        error: mapFirestoreError(error),
      };
    }
  }
}

/**
 * Maps any Firestore failure to a generic client-facing error. Rule
 * rejections and network failures are distinguished so the caller can offer
 * "try again" vs. "fix your input", but the underlying reason is never
 * surfaced (spec Rule 6 — generic client errors).
 */
function mapFirestoreError(error: unknown): AppError {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  const lower = message.toLowerCase();
  if (
    lower.includes('permission') ||
    lower.includes('insufficient') ||
    lower.includes('rejected')
  ) {
    return { code: 'rejected_write', retryable: false, message: 'That change could not be saved.' };
  }
  return {
    code: 'network',
    message: 'Could not reach the server. Check your connection.',
  };
}
