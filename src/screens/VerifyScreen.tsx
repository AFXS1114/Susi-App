import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { AuthService } from '../services/auth';
import { initializeFirebase } from '../services/firebase';
import { EmailVerifyView } from './EmailVerifyView';

export const VerifyScreen: React.FC = () => {
  const { t } = useTranslation();
  const { auth, refreshAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | undefined>();
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const sentOnMountRef = useRef(false);

  const authService = useMemo(() => {
    try {
      const firebase = initializeFirebase();
      return new AuthService(firebase.auth);
    } catch {
      console.error('Firebase init failed');
      return null;
    }
  }, []);

  useEffect(() => {
    // Auto-send the verification email once when entering unverified state.
    if (auth.status === 'unverified' && authService && !sentOnMountRef.current) {
      sentOnMountRef.current = true;
      void authService.sendVerification();
    }
  }, [auth.status, authService]);

  const sendVerificationEmail = useCallback(async () => {
    if (!authService) return;
    setLoading(true);
    setDisabled(true);
    setStatusMessage(undefined);
    setErrorMessage(undefined);
    const result = await authService.sendVerification();
    setLoading(false);
    setDisabled(false);
    if ('error' in result) {
      setErrorMessage(result.error.message);
    } else {
      setStatusMessage(t('verify.resent', 'Verification email sent. Check your inbox.'));
    }
  }, [authService, t]);

  const handleResend = async () => {
    await sendVerificationEmail();
  };

  const handleCheckVerified = async () => {
    setLoading(true);
    setDisabled(true);
    setStatusMessage(undefined);
    setErrorMessage(undefined);
    const verified = await refreshAuth();
    setLoading(false);
    setDisabled(false);
    if (!verified) {
      setErrorMessage(
        t(
          'verify.notYetVerified',
          'Your email is not verified yet. Please check your inbox and try again.'
        )
      );
    }
  };

  const handleLogout = async () => {
    if (!authService) return;
    setLoading(true);
    setDisabled(true);
    await authService.signOut();
    setLoading(false);
    setDisabled(false);
  };

  return (
    <EmailVerifyView
      loading={loading}
      disabled={disabled}
      statusMessage={statusMessage}
      errorMessage={errorMessage}
      onResend={handleResend}
      onCheckVerified={handleCheckVerified}
      onLogout={handleLogout}
      testID="verify-screen"
    />
  );
};
