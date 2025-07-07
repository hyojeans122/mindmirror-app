import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { signIn, signInWithOAuth } from '../../services/auth';
import AppleSignInButton from '../../components/auth/AppleSignInButton';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface Props {
  navigation: NativeStackNavigationProp<any>;
}

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleEmailLogin = async (): Promise<void> => {
    if (!email || !password) {
      Alert.alert('오류', '이메일과 비밀번호를 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      console.log('🔧 로그인 시도:', { email }); // 디버깅용 로그
      
      const result = await signIn({ email, password });
      console.log('✅ 로그인 성공:', result); // 디버깅용 로그
      
      // 로그인 성공 시 자동으로 메인 화면으로 이동 (AuthContext에서 처리)
      // 임시로 알림만 표시
      Alert.alert('로그인 성공', '환영합니다!');
    } catch (error: any) {
      console.error('❌ 로그인 실패:', error); // 디버깅용 로그
      Alert.alert('로그인 실패', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await signInWithOAuth('google');
      console.log('✅ Google 로그인 성공:', result);
      
      // 🔧 프로필 생성 여부에 따른 메시지 구분 (타입 안전성 확보)
      const isNewUser = (result as any)?.isNewUser;
      const welcomeMessage = isNewUser 
        ? '회원가입이 완료되었습니다! 환영합니다!' 
        : '다시 돌아오신 것을 환영합니다!';
      
      Alert.alert('Google 로그인 성공', welcomeMessage);
    } catch (error: any) {
      console.error('❌ Google 로그인 실패:', error);
      
      // 🔧 개선된 오류 처리 및 사용자 피드백
      handleGoogleLoginError(error);
    } finally {
      setLoading(false);
    }
  };

  // 🔧 구글 로그인 오류 전용 처리 함수
  const handleGoogleLoginError = (error: any): void => {
    // 사용자 취소는 알림 없이 조용히 처리
    if (error.code === 'USER_CANCELLED') {
      console.log('📋 사용자가 Google 로그인을 취소했습니다.');
      return; // 알림 없이 종료
    }

    // 프로필 생성 관련 오류
    if (error.message?.includes('profiles') || error.message?.includes('foreign key')) {
      Alert.alert(
        '계정 설정 오류',
        '계정 생성 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
        [
          { text: '다시 시도', onPress: () => handleGoogleLogin() },
          { text: '취소', style: 'cancel' }
        ]
      );
      return;
    }

    // 네트워크 관련 오류
    if (error.code === 'NETWORK_ERROR' || error.message?.includes('network') || error.message?.includes('timeout')) {
      Alert.alert(
        '연결 오류',
        '인터넷 연결을 확인한 후 다시 시도해주세요.',
        [
          { text: '다시 시도', onPress: () => handleGoogleLogin() },
          { text: '취소', style: 'cancel' }
        ]
      );
      return;
    }

    // API 호출 제한 오류 (429)
    if (error.message?.includes('429') || error.message?.includes('rate limit')) {
      Alert.alert(
        '일시적 오류',
        '서버가 일시적으로 바쁩니다. 몇 분 후 다시 시도해주세요.',
        [{ text: '확인' }]
      );
      return;
    }

    // 일반 오류 (재시도 옵션 포함)
    const errorMessage = error.message || 'Google 로그인 중 오류가 발생했습니다.';
    Alert.alert(
      'Google 로그인 오류',
      errorMessage,
      [
        { text: '다시 시도', onPress: () => handleGoogleLogin() },
        { text: '확인', style: 'cancel' }
      ]
    );
  };

  const handleAppleLoginSuccess = (user: any, session: any): void => {
    console.log('✅ Apple 로그인 성공:', { user, session });
    Alert.alert('Apple 로그인 성공', '환영합니다!');
  };

  const handleAppleLoginError = (error: any): void => {
    console.error('❌ Apple 로그인 실패:', error);
    // AppleSignInButton에서 이미 에러 처리를 하므로 여기서는 로그만 기록
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>MindMirror</Text>
          <Text style={styles.subtitle}>마음을 기록하고 성찰하는 공간</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="이메일"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="비밀번호"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity 
            style={[styles.button, styles.primaryButton]}
            onPress={handleEmailLogin}
            disabled={loading}
          >
            <Text style={[styles.buttonText, styles.primaryButtonText]}>
              {loading ? '로그인 중...' : '로그인'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.button, styles.googleButton]}
            onPress={handleGoogleLogin}
            disabled={loading}
          >
            <Text style={[styles.buttonText, styles.googleButtonText]}>
              Google로 로그인
            </Text>
          </TouchableOpacity>

          <AppleSignInButton
            onSuccess={handleAppleLoginSuccess}
            onError={handleAppleLoginError}
            onLoading={setLoading}
            style={styles.appleButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>계정이 없으신가요?</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.linkText}>회원가입</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 50,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    marginBottom: 30,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E1E5E9',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  googleButton: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E1E5E9',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: 'white',
  },
  googleButtonText: {
    color: '#333',
  },
  appleButton: {
    marginVertical: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginRight: 5,
  },
  linkText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  debugSection: {
    marginTop: 20,
    alignItems: 'center',
  },
  debugButton: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 15,
  },
  debugButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
