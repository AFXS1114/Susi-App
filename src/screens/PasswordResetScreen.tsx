import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthService } from '../services/auth';
import { initializeFirebase } from '../services/firebase';
import { PasswordResetView } from './PasswordResetView';

type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Verify: undefined;
  PasswordReset: undefined;
};

export const PasswordResetScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [successMessage, setSuccessMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [disabled, setDisabled] = useState(false);

  const authService = useMemo(() => {
    try {
      const firebase = initializeFirebase();
      return new AuthService(firebase.auth);
    } catch {
      console.error('Firebase init failed');
      return null;
    }
  }, []);

  const validateForm = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError(t('login.emailError', 'Email is required'));
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError(t('login.invalidEmail', 'Invalid email address'));
      return false;
    }
    setEmailError(undefined);
    return true;
  };

  const handleSubmit = async () => {
    setSuccessMessage(undefined);
    if (!validateForm()) return;
    if (!authService) {
      setEmailError(t('common.error', 'Something went wrong. Please try again.'));
      return;
    }

    setLoading(true);
    setDisabled(true);

    const result = await authService.resetPassword(email.trim());

    setLoading(false);
    setDisabled(false);

    if ('error' in result) {
      setEmailError(result.error.message);
    } else {
      setSuccessMessage(
        t('reset.sent', 'If an account exists for that email, a password reset link has been sent.')
      );
    }
  };

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  return (
    <PasswordResetView
      email={email}
      emailError={emailError}
      successMessage={successMessage}
      loading={loading}
      disabled={disabled}
      onEmailChange={(value) => {
        setEmail(value);
        if (successMessage) setSuccessMessage(undefined);
      }}
      onSubmit={handleSubmit}
      onBackPress={handleBackPress}
      testID="password-reset-screen"
    />
  );
};
