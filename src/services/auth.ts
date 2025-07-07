import { supabase } from './supabase';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { 
  signInWithGoogleReliable as googleSignIn, 
  getReliableErrorMessage
} from './reliableGoogleAuth';

// React Native 환경에서 웹 브라우저 설정
WebBrowser.maybeCompleteAuthSession();

// MindMirror Mobile Auth Service
// 웹 MVP의 인증 로직을 React Native에 최적화
// OAuth 인증을 Expo AuthSession으로 대체

export interface AuthError {
  message: string;
  status?: number;
}

export interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface ProfileUpdate {
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  username?: string | null;
}

// 보안 로깅 함수 (React Native용)
const secureLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    console[level](`🔐 [AUTH] ${message}`, data);
  }
};

// 에러 메시지 한글화
const translateAuthError = (errorMessage: string): string => {
  const errorTranslations: Record<string, string> = {
    "Email not confirmed": "이메일 인증을 완료해주세요. 회원가입 시 발송된 인증 이메일을 확인하세요.",
    "Invalid login credentials": "이메일 또는 비밀번호가 잘못되었습니다.",
    "User not found": "등록되지 않은 이메일입니다.",
    "Password is too weak": "비밀번호가 너무 약합니다. 6자 이상 입력해주세요.",
    "Email already registered": "이미 가입된 이메일입니다.",
    "Unable to validate email address: invalid format": "유효하지 않은 이메일 형식입니다.",
    "Database error saving new user": "사용자 정보 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
    "signup_disabled": "회원가입이 일시적으로 비활성화되었습니다.",
    "too_many_requests": "너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.",
    "rate_limit_exceeded": "로그인 시도 횟수를 초과했습니다. 잠시 후 다시 시도해주세요.",
  };

  return errorTranslations[errorMessage] || errorMessage;
};

// 이메일 형식 검증
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// 비밀번호 강도 검증 (간단한 버전)
const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (password.length < 6) {
    return { isValid: false, message: '비밀번호는 6자 이상이어야 합니다.' };
  }
  return { isValid: true };
};

// 회원가입
export const signUp = async ({ email, password, fullName }: SignUpData) => {
  try {
    const sanitizedEmail = email.toLowerCase().trim();
    const sanitizedFullName = fullName?.trim();
    
    if (!validateEmail(sanitizedEmail)) {
      throw new Error("유효하지 않은 이메일 형식입니다.");
    }
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }
    
    secureLog('info', '회원가입 시작', { email: sanitizedEmail, fullName: sanitizedFullName });
    
    const { data, error } = await supabase.auth.signUp({
      email: sanitizedEmail,
      password,
      options: {
        data: {
          full_name: sanitizedFullName,
        },
      },
    });

    if (error) {
      secureLog('error', '회원가입 실패', { error: error.message });
      throw error;
    }

    // 사용자가 생성되었고 fullName이 있는 경우, profiles 테이블에 직접 저장
    if (data.user && sanitizedFullName) {
      try {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            full_name: sanitizedFullName,
            email: sanitizedEmail,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'id'
          });

        if (profileError) {
          secureLog('warn', 'Profile 저장 실패', { error: profileError.message });
          // 프로필 저장 실패는 회원가입 자체를 실패시키지 않음
        } else {
          secureLog('info', 'Profile 저장 성공', { userId: data.user.id });
        }
      } catch (profileError: any) {
        secureLog('warn', 'Profile 저장 예외', { error: profileError.message });
      }
    }

    secureLog('info', '회원가입 성공', { userId: data.user?.id });
    return { user: data.user, session: data.session };
  } catch (error: any) {
    throw {
      message: translateAuthError(error.message) || "회원가입 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 로그인
export const signIn = async ({ email, password }: SignInData) => {
  try {
    const sanitizedEmail = email.toLowerCase().trim();
    
    if (!validateEmail(sanitizedEmail)) {
      throw new Error("유효하지 않은 이메일 형식입니다.");
    }
    
    secureLog('info', '로그인 시작', { email: sanitizedEmail });
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email: sanitizedEmail,
      password,
    });

    if (error) {
      secureLog('error', '로그인 실패', { error: error.message });
      throw error;
    }

    secureLog('info', '로그인 성공', { userId: data.user?.id });
    return { user: data.user, session: data.session };
  } catch (error: any) {
    throw {
      message: translateAuthError(error.message) || "로그인 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// OAuth 로그인 (Google, Apple 등) - 프로필 생성 포함 버전
export const signInWithOAuth = async (provider: 'google' | 'apple') => {
  try {
    secureLog('info', `${provider} 로그인 시작`);
    
    if (provider === 'google') {
      // ✅ 동작하던 Reliable Google 인증 사용
      const result = await googleSignIn() as any;
      
      // reliableGoogleAuth 형태를 기존 형태로 변환
      if (!result.success || !result.user || !result.session) {
        throw new Error(result.message || 'Google 로그인에 실패했습니다.');
      }
      
      // 프로필 생성 처리 (기존 로직 유지)
      let userInfo = null;
      let isNewUser = false;
      
      try {
        // 프로필 존재 여부 확인
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', result.user.id)
          .single();
        
        isNewUser = !existingProfile;
        
        if (isNewUser) {
          // 새 사용자인 경우 프로필 생성
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: result.user.id,
              full_name: result.user.user_metadata?.full_name || result.user.user_metadata?.name,
              email: result.user.email,
              avatar_url: result.user.user_metadata?.avatar_url || result.user.user_metadata?.picture,
              updated_at: new Date().toISOString(),
            })
            .select()
            .single();
          
          if (profileError) {
            secureLog('warn', 'Google 프로필 생성 실패', { error: profileError.message });
          } else {
            userInfo = profileData;
            secureLog('info', 'Google 프로필 생성 성공', { userId: result.user.id });
          }
        }
      } catch (profileError: any) {
        secureLog('warn', 'Google 프로필 처리 예외', { error: profileError.message });
      }
      
      return {
        success: true,
        user: result.user,
        session: result.session,
        userInfo,
        isNewUser,
        message: isNewUser ? '회원가입이 완료되었습니다!' : '로그인 성공!'
      };
    } else if (provider === 'apple') {
      // 기존 Apple 인증 사용
      return await signInWithApple();
    } else {
      throw new Error(`지원하지 않는 OAuth 제공자입니다: ${provider}`);
    }
  } catch (error: any) {
    secureLog('error', `${provider} 로그인 실패`, { error: error.message });
    
    // Google 에러인 경우 번역된 메시지 사용
    if (provider === 'google') {
      throw {
        message: getReliableErrorMessage(error),
        status: error.code,
      } as AuthError;
    }
    
    throw {
      message: translateAuthError(error.message) || `${provider} 로그인 중 오류가 발생했습니다.`,
      status: error.status,
    } as AuthError;
  }
};

// Apple Sign-In (iOS 전용)
export const signInWithApple = async () => {
  try {
    // iOS에서만 Apple Sign-In 사용 가능
    if (Platform.OS !== 'ios') {
      throw new Error('Apple Sign-In은 iOS에서만 사용할 수 있습니다.');
    }

    // Apple Sign-In 사용 가능 여부 확인
    const isAvailable = await AppleAuthentication.isAvailableAsync();
    if (!isAvailable) {
      throw new Error('이 기기에서는 Apple Sign-In을 사용할 수 없습니다.');
    }

    secureLog('info', 'Apple Sign-In 시작');

    // Apple 인증 요청
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    secureLog('info', 'Apple 인증 완료', { 
      user: credential.user,
      email: credential.email 
    });

    // Supabase에서 Apple ID 토큰으로 인증
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken!,
    });

    if (error) {
      secureLog('error', 'Supabase Apple 인증 실패', { error: error.message });
      throw error;
    }

    // 프로필 정보가 있는 경우 저장 (최초 로그인 시에만)
    if (data.user && credential.fullName) {
      const fullName = [
        credential.fullName.givenName,
        credential.fullName.familyName
      ].filter(Boolean).join(' ');

      if (fullName) {
        try {
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert({
              id: data.user.id,
              full_name: fullName,
              email: credential.email || data.user.email,
              updated_at: new Date().toISOString(),
            }, {
              onConflict: 'id'
            });

          if (profileError) {
            secureLog('warn', 'Apple 프로필 저장 실패', { error: profileError.message });
          } else {
            secureLog('info', 'Apple 프로필 저장 성공', { userId: data.user.id });
          }
        } catch (profileError: any) {
          secureLog('warn', 'Apple 프로필 저장 예외', { error: profileError.message });
        }
      }
    }

    secureLog('info', 'Apple Sign-In 성공', { userId: data.user?.id });
    return { user: data.user, session: data.session };

  } catch (error: any) {
    // 사용자가 취소한 경우
    if (error.code === 'ERR_REQUEST_CANCELED') {
      secureLog('info', 'Apple Sign-In 사용자 취소');
      throw {
        message: 'Apple 로그인이 취소되었습니다.',
        status: 4001, // 사용자 취소 상태 코드
      } as AuthError;
    }

    secureLog('error', 'Apple Sign-In 실패', { error: error.message });
    throw {
      message: translateAuthError(error.message) || 'Apple 로그인 중 오류가 발생했습니다.',
      status: error.status,
    } as AuthError;
  }
};

// Apple Sign-In 사용 가능 여부 확인
export const isAppleSignInAvailable = async (): Promise<boolean> => {
  try {
    if (Platform.OS !== 'ios') {
      return false;
    }
    return await AppleAuthentication.isAvailableAsync();
  } catch (error) {
    secureLog('error', 'Apple Sign-In 사용 가능 여부 확인 실패', { error });
    return false;
  }
};

// 로그아웃
export const signOut = async () => {
  try {
    secureLog('info', '로그아웃 시작');
    
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      secureLog('error', '로그아웃 실패', { error: error.message });
      throw error;
    }
    
    // 플랫폼별 저장소 정리
    try {
      // 웹 환경인지 확인
      if (typeof window !== 'undefined' && window.localStorage) {
        // 웹 환경: localStorage 사용
        localStorage.removeItem('user_preferences');
        localStorage.removeItem('app_settings');
        localStorage.removeItem('cached_diaries');
        secureLog('info', '웹 localStorage 정리 완료');
      } else {
        // 모바일 환경: AsyncStorage 사용
        await AsyncStorage.removeItem('user_preferences');
        await AsyncStorage.removeItem('app_settings');
        await AsyncStorage.removeItem('cached_diaries');
        secureLog('info', 'AsyncStorage 정리 완료');
      }
    } catch (storageError: any) {
      secureLog('warn', '저장소 정리 실패', { error: storageError.message });
      // 저장소 정리 실패는 로그아웃 자체를 실패시키지 않음
    }
    
    secureLog('info', '로그아웃 성공');
  } catch (error: any) {
    throw {
      message: error.message || "로그아웃 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 현재 사용자 정보 가져오기
export const getCurrentUser = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      secureLog('error', '사용자 정보 조회 실패', { error: error.message });
      throw error;
    }

    return user;
  } catch (error: any) {
    throw {
      message: error.message || "사용자 정보를 가져오는 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 세션 정보 가져오기
export const getSession = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      secureLog('error', 'getSession 실패', { error: error.message });
      throw error;
    }

    return session;
  } catch (error: any) {
    throw {
      message: error.message || "세션 정보를 가져오는 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 비밀번호 재설정
export const resetPassword = async (email: string) => {
  try {
    const sanitizedEmail = email.toLowerCase().trim();
    
    if (!validateEmail(sanitizedEmail)) {
      throw new Error("유효하지 않은 이메일 형식입니다.");
    }
    
    secureLog('info', '비밀번호 재설정 시작', { email: sanitizedEmail });
    
    const { error } = await supabase.auth.resetPasswordForEmail(sanitizedEmail);

    if (error) {
      secureLog('error', '비밀번호 재설정 실패', { error: error.message });
      throw error;
    }
    
    secureLog('info', '비밀번호 재설정 이메일 전송 완료');
  } catch (error: any) {
    throw {
      message: error.message || "비밀번호 재설정 이메일 전송 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 프로필 업데이트
export const updateProfile = async (updates: ProfileUpdate) => {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("인증되지 않은 사용자입니다.");

    secureLog('info', '프로필 업데이트 시작', { userId: user.id });

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      secureLog('error', '프로필 업데이트 실패', { error: error.message });
      throw error;
    }

    secureLog('info', '프로필 업데이트 성공');
    return data;
  } catch (error: any) {
    throw {
      message: error.message || "프로필 업데이트 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 사용자 프로필 가져오기
export const getUserProfile = async (userId?: string) => {
  try {
    const targetUserId = userId || (await getCurrentUser())?.id;
    if (!targetUserId) throw new Error("사용자 ID가 없습니다.");

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', targetUserId)
      .single();

    if (error) {
      secureLog('error', '프로필 조회 실패', { error: error.message });
      throw error;
    }

    return data;
  } catch (error: any) {
    throw {
      message: error.message || "프로필 정보를 가져오는 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// 인증 상태 변경 리스너
export const onAuthStateChange = (callback: (event: string, session: any) => void) => {
  return supabase.auth.onAuthStateChange((event, session) => {
    secureLog('info', '인증 상태 변경', { event, userId: session?.user?.id });
    callback(event, session);
  });
};

// 인증 메일 재발송
export const resendConfirmationEmail = async (email: string) => {
  try {
    const sanitizedEmail = email.toLowerCase().trim();
    
    if (!validateEmail(sanitizedEmail)) {
      throw new Error("유효하지 않은 이메일 형식입니다.");
    }
    
    secureLog('info', '인증 메일 재발송 시작', { email: sanitizedEmail });
    
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: sanitizedEmail,
    });

    if (error) {
      secureLog('error', '인증 메일 재발송 실패', { error: error.message });
      throw error;
    }
    
    secureLog('info', '인증 메일 재발송 완료');
  } catch (error: any) {
    throw {
      message: error.message || "인증 메일 재발송 중 오류가 발생했습니다.",
      status: error.status,
    } as AuthError;
  }
};

// Supabase 연결 상태 테스트
export const testSupabaseConnection = async () => {
  try {
    secureLog('info', 'Supabase 연결 테스트 시작');
    
    // 간단한 쿼리로 연결 테스트
    const { data, error } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);
    
    if (error) {
      secureLog('error', 'Supabase 연결 실패', { error: error.message });
      throw error;
    }
    
    secureLog('info', 'Supabase 연결 성공');
    return true;
  } catch (error: any) {
    secureLog('error', 'Supabase 연결 테스트 실패', { error: error.message });
    return false;
  }
};

// Google 로그인 사용 가능 여부 확인 (간단한 버전)
const isGoogleSignInAvailable = (): boolean => {
  try {
    // Google 클라이언트 ID가 설정되어 있으면 사용 가능으로 간주
    const clientId = Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || 
                     Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
                     Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    return !!clientId;
  } catch (error) {
    return false;
  }
};

// OAuth 로그인 사용 가능 여부 확인
export const isOAuthAvailable = async (provider: 'google' | 'apple'): Promise<boolean> => {
  try {
    if (provider === 'google') {
      return isGoogleSignInAvailable();
    } else if (provider === 'apple') {
      return await isAppleSignInAvailable();
    }
    return false;
  } catch (error) {
    secureLog('error', `${provider} 사용 가능 여부 확인 실패`, { error });
    return false;
  }
};

// 이메일 확인 여부 체크
export const isEmailConfirmed = (user: any) => {
  return user?.email_confirmed_at !== null;
};
