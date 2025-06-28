import React, { useEffect, useState } from 'react';
import { Platform, Alert } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { signInWithApple, isAppleSignInAvailable } from '../../services/auth';

interface AppleSignInButtonProps {
  onSuccess?: (user: any, session: any) => void;
  onError?: (error: any) => void;
  onLoading?: (loading: boolean) => void;
  style?: any;
}

const AppleSignInButton: React.FC<AppleSignInButtonProps> = ({
  onSuccess,
  onError,
  onLoading,
  style,
}) => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkAvailability();
  }, []);

  const checkAvailability = async () => {
    try {
      const available = await isAppleSignInAvailable();
      setIsAvailable(available);
    } catch (error) {
      console.error('Apple Sign-In 사용 가능 여부 확인 실패:', error);
      setIsAvailable(false);
    }
  };

  const handleAppleSignIn = async () => {
    try {
      setIsLoading(true);
      onLoading?.(true);

      const result = await signInWithApple();
      
      if (result.user && result.session) {
        onSuccess?.(result.user, result.session);
      }
    } catch (error: any) {
      console.error('Apple Sign-In 실패:', error);
      
      // 사용자가 취소한 경우는 에러 알림을 표시하지 않음
      if (error.status !== 'USER_CANCELLED') {
        Alert.alert(
          'Apple 로그인 실패',
          error.message || 'Apple 로그인 중 오류가 발생했습니다.'
        );
        onError?.(error);
      }
    } finally {
      setIsLoading(false);
      onLoading?.(false);
    }
  };

  // iOS가 아니거나 Apple Sign-In을 사용할 수 없는 경우 렌더링하지 않음
  if (Platform.OS !== 'ios' || !isAvailable) {
    return null;
  }

  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={8}
      style={[
        {
          width: '100%',
          height: 50,
          marginVertical: 8,
        },
        style,
      ]}
      onPress={handleAppleSignIn}
      disabled={isLoading}
    />
  );
};

export default AppleSignInButton;