import { supabase } from './supabase';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
    
    if (!validateEmail(sanitizedEmail)) {
      throw new Error("유효하지 않은 이메일 형식입니다.");
    }
    
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }
    
    secureLog('info', '회원가입 시작', { email: sanitizedEmail });
    
    const { data, error } = await supabase.auth.signUp({
      email: sanitizedEmail,
      password,
      options: {
        data: {
          full_name: fullName?.trim(),
        },
      },
    });

    if (error) {
      secureLog('error', '회원가입 실패', { error: error.message });
      throw error;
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

// OAuth 로그인 (Google, Apple 등)
export const signInWithOAuth = async (provider: 'google' | 'apple') => {
  try {
    secureLog('info', `${provider} 로그인 시작`);
    
    // Expo AuthSession을 사용한 OAuth 설정
    const redirectUri = AuthSession.makeRedirectUri({
      useProxy: true,
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectUri,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      secureLog('error', `${provider} 로그인 실패`, { error: error.message });
      throw error;
    }

    if (data.url) {
      // 웹 브라우저에서 OAuth 플로우 시작
      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectUri
      );

      if (result.type === 'success') {
        const { url } = result;
        // URL에서 토큰 추출 및 세션 설정
        const { data: sessionData, error: sessionError } = await supabase.auth.getSessionFromUrl(url);
        
        if (sessionError) {
          throw sessionError;
        }

        secureLog('info', `${provider} 로그인 성공`, { userId: sessionData.user?.id });
        return { user: sessionData.user, session: sessionData.session };
      }
    }

    throw new Error('OAuth 인증이 취소되었습니다.');
  } catch (error: any) {
    secureLog('error', `${provider} 로그인 예외`, { error: error.message });
    throw {
      message: translateAuthError(error.message) || `${provider} 로그인 중 오류가 발생했습니다.`,
      status: error.status,
    } as AuthError;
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
    
    // AsyncStorage에서 추가 정보 삭제
    await AsyncStorage.removeItem('user_preferences');
    await AsyncStorage.removeItem('app_settings');
    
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

// 이메일 확인 여부 체크
export const isEmailConfirmed = (user: any) => {
  return user?.email_confirmed_at !== null;
};
