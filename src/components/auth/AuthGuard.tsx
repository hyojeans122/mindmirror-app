import React, { ReactNode } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import useUserValidation from '../../hooks/useUserValidation';
import { useAuth } from '../../contexts/AuthContext';

// 🛡️ AuthGuard Props 타입 정의
interface AuthGuardProps {
  children: ReactNode;
  fallback?: ReactNode;                    // 인증 실패 시 표시할 컴포넌트
  requireProfile?: boolean;                // 프로필 필수 여부 (기본값: true)
  redirectTo?: string;                    // 인증 실패 시 리디렉션할 화면
  showLoadingSpinner?: boolean;           // 로딩 스피너 표시 여부
  onAuthRequired?: () => void;            // 인증 필요 시 콜백
  onProfileRequired?: () => void;         // 프로필 필요 시 콜백
}

/**
 * 🛡️ AuthGuard Component
 * 
 * 보호된 라우트에 대한 접근을 제어하는 인증 미들웨어
 * 
 * @param children - 보호할 컴포넌트들
 * @param requireProfile - 프로필 필수 여부 (기본값: true)
 * @param fallback - 인증 실패 시 표시할 대체 컴포넌트
 * @param redirectTo - 인증 실패 시 이동할 화면
 * 
 * 사용 예시:
 * ```tsx
 * <AuthGuard requireProfile={true} redirectTo="Login">
 *   <DiaryWriteScreen />
 * </AuthGuard>
 * ```
 */
export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  fallback,
  requireProfile = true,
  redirectTo,
  showLoadingSpinner = true,
  onAuthRequired,
  onProfileRequired,
}) => {
  const navigation = useNavigation();
  const { signOut } = useAuth();
  const { 
    isAuthenticated, 
    hasProfile, 
    isLoading, 
    error, 
    isValidated,
    validateUser
  } = useUserValidation();

  // 🔄 로딩 중 표시
  if (isLoading && showLoadingSpinner) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>사용자 인증 확인 중...</Text>
      </View>
    );
  }

  // 🚫 인증 실패 처리
  if (!isAuthenticated) {
    if (onAuthRequired) {
      onAuthRequired();
    }

    if (redirectTo) {
      // 리디렉션 로직
      setTimeout(() => {
        navigation.navigate(redirectTo as never);
      }, 100);
    }

    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>🔐 로그인이 필요합니다</Text>
        <Text style={styles.errorMessage}>
          이 기능을 사용하려면 먼저 로그인해 주세요.
        </Text>
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => signOut()}
        >
          <Text style={styles.loginButtonText}>로그인하기</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 🚫 프로필 부재 처리 (requireProfile이 true인 경우)
  if (requireProfile && !hasProfile) {
    if (onProfileRequired) {
      onProfileRequired();
    }

    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>👤 프로필 설정이 필요합니다</Text>
        <Text style={styles.errorMessage}>
          서비스를 이용하려면 프로필을 설정해 주세요.
          {'\n'}다시 로그인하면 자동으로 프로필이 생성됩니다.
        </Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={async () => {
            const result = await validateUser();
            if (!result.success) {
              Alert.alert(
                '프로필 생성 실패',
                '프로필을 찾을 수 없습니다. 다시 로그인해 주세요.',
                [
                  {
                    text: '로그인 화면으로',
                    onPress: () => navigation.navigate('Login' as never)
                  }
                ]
              );
            }
          }}
        >
          <Text style={styles.retryButtonText}>다시 확인</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => signOut()}
        >
          <Text style={styles.loginButtonText}>다시 로그인</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 🚫 기타 오류 처리
  if (error && !isValidated) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>⚠️ 인증 오류</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => validateUser()}
        >
          <Text style={styles.retryButtonText}>다시 시도</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ✅ 인증 성공 - 자식 컴포넌트 렌더링
  if (isValidated) {
    return <>{children}</>;
  }

  // 🔄 기본 로딩 상태
  return (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color="#007AFF" />
      <Text style={styles.loadingText}>인증 확인 중...</Text>
    </View>
  );
};

/**
 * 🔗 withAuthGuard HOC
 * 
 * 컴포넌트를 AuthGuard로 감싸는 고차 컴포넌트
 * 
 * 사용 예시:
 * ```tsx
 * export default withAuthGuard(DiaryWriteScreen, {
 *   requireProfile: true,
 *   redirectTo: 'Login'
 * });
 * ```
 */
export const withAuthGuard = <P extends object>(
  Component: React.ComponentType<P>,
  guardProps: Omit<AuthGuardProps, 'children'> = {}
) => {
  return (props: P) => (
    <AuthGuard {...guardProps}>
      <Component {...props} />
    </AuthGuard>
  );
};

// 🎨 스타일 정의
const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default AuthGuard; 