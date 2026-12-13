/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
} from '@react-native-firebase/auth';
import type { Auth } from '@react-native-firebase/auth';

// Generic error mapping per spec Rule 6
export function mapAuthError(error: any): { message: string; code?: string } {
  // Never reveal email existence – same message for user-not-found, wrong-password, and invalid-credential
  const genericMessages: Record<string, string> = {
    'auth/invalid-email': 'Invalid email address.',
    'auth/missing-email': 'Email is required.',
    'auth/user-not-found': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/email-already-in-use': 'This email is already registered.',
    'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait 30 seconds.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/expired-action-code': 'Link expired. Request a new password reset.',
    'auth/invalid-action-code': 'Invalid link.',
    'auth/missing-verification-code': 'Verification code is required.',
    'auth/invalid-verification-code': 'Invalid verification code.',
  };
  const message = genericMessages[error?.code] || 'An error occurred. Please try again.';
  return { message };
}

export class AuthService {
  private auth: Auth;
  private failedAttempts = 0;
  private cooldownUntil = 0;

  constructor(auth: Auth) {
    this.auth = auth;
  }

  // Reset after successful sign-in or sign-up
  private resetBackoff(): void {
    this.failedAttempts = 0;
    this.cooldownUntil = 0;
  }

  // Client-side backoff after 3 failed attempts (30s mitigation)
  private checkBackoff(): boolean {
    const now = Date.now();
    if (now < this.cooldownUntil) {
      return false; // still cooling down
    }
    if (this.failedAttempts >= 3) {
      this.cooldownUntil = now + 30_000; // 30 seconds
      return false;
    }
    return true;
  }

  async signUp(
    email: string,
    password: string
  ): Promise<{ uid: string } | { error: { message: string } }> {
    if (!this.checkBackoff())
      return { error: { message: 'Too many attempts. Please wait 30 seconds.' } };

    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      this.resetBackoff();
      return { uid: userCredential.user.uid };
    } catch (error: any) {
      this.failedAttempts++;
      return { error: mapAuthError(error) };
    }
  }

  async signIn(
    email: string,
    password: string
  ): Promise<{ uid: string } | { error: { message: string } }> {
    if (!this.checkBackoff())
      return { error: { message: 'Too many attempts. Please wait 30 seconds.' } };

    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      this.resetBackoff();
      // Email verification is enforced by Firestore rules; we return the UID now.
      return { uid: userCredential.user.uid };
    } catch (error: any) {
      this.failedAttempts++;
      return { error: mapAuthError(error) };
    }
  }

  async resetPassword(email: string): Promise<{ success: true } | { error: { message: string } }> {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return { success: true };
    } catch (error: any) {
      return { error: mapAuthError(error) };
    }
  }

  async sendVerification(): Promise<{ success: true } | { error: { message: string } }> {
    const user = this.auth.currentUser;
    if (!user) return { error: { message: 'No user signed in.' } };
    try {
      await sendEmailVerification(user);
      return { success: true };
    } catch (error: any) {
      return { error: mapAuthError(error) };
    }
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
    this.resetBackoff();
  }

  // React hook to listen to auth state changes
  onAuthChanged(callback: (user: any | null) => void): () => void {
    return this.auth.onAuthStateChanged(callback);
  }
}
