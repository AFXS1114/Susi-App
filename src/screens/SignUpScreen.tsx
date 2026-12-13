import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AuthService } from '../services/auth';
import { initializeFirebase } from '../services/firebase';
import { SignUpView } from './SignUpView';

type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Verify: undefined;
  PasswordReset: undefined;
};

export const SignUpScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [confirmPasswordError, setConfirmPasswordError] = useState<string | undefined>();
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
    let valid = true;
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailError(t('login.emailError', 'Email is required'));
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError(t('login.invalidEmail', 'Invalid email address'));
      valid = false;
    } else {
      setEmailError(undefined);
    }

    if (!password) {
      setPasswordError(t('login.passwordError', 'Password is required'));
      valid = false;
    } else if (password.length < 6) {
      setPasswordError(t('login.weakPassword', 'Password must be at least 6 characters'));
      valid = false;
    } else {
      setPasswordError(undefined);
    }

    if (!confirmPassword) {
      setConfirmPasswordError(t('signup.confirmPasswordError', 'Please confirm your password'));
      valid = false;
    } else if (confirmPassword !== password) {
      setConfirmPasswordError(t('signup.passwordsDontMatch', 'Passwords do not match'));
      valid = false;
    } else {
      setConfirmPasswordError(undefined);
    }

    return valid;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!authService) {
      setEmailError(t('common.error', 'Something went wrong. Please try again.'));
      return;
    }

    setLoading(true);
    setDisabled(true);

    const result = await authService.signUp(email.trim(), password);

    setLoading(false);
    setDisabled(false);

    if ('error' in result) {
      setEmailError(result.error.message);
    }
    // On success, AuthContext will update via onAuthStateChanged
  };

  const handleLoginPress = () => {
    navigation.navigate('Login');
  };

  return (
    <SignUpView
      email={email}
      password={password}
      confirmPassword={confirmPassword}
      emailError={emailError}
      passwordError={passwordError}
      confirmPasswordError={confirmPasswordError}
      loading={loading}
      disabled={disabled}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onConfirmPasswordChange={setConfirmPassword}
      onSubmit={handleSubmit}
      onLoginPress={handleLoginPress}
      testID="signup-screen"
    />
  );
};
