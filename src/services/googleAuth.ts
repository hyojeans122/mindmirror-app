/**
 * Google OAuth Authentication Service for MindMirror
 * 
 * 유지보수성을 고려한 Google 로그인 전용 서비스
 * - Expo AuthSession 기반 OAuth 2.0 플로우
 * - Supabase 연동 및 프로필 자동 저장
 * - 플랫폼별 최적화 (Android/iOS/Web)
 * - 포괄적 에러 처리 및 로깅
 */

import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from './supabase';

// 웹 브라우저 세션 완료 처리
WebBrowser.maybeCompleteAuthSession();

// 환경 변수에서 Google 클라이언트 ID 가져오기
const getGoogleClientId = () => {
  const config = Constants.expoConfig?.extra;
  
  if (Platform.OS === 'ios') {
    return config?.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  } else if (Platform.OS === 'android') {
    return config?.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  } else {
    return config?.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  }
};

// Google OAuth 설정
const GOOGLE_CONFIG = {
  clientId: getGoogleClientId(),
  scopes: ['openid', 'email', 'profile'], // 순서 변경 및 최소화
  additionalParameters: {},
  customParameters: {
    prompt: 'select_account', // 항상 계정 선택 화면 표시
  },
};

// Google OAuth 디스커버리 문서
const GOOGLE_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
  userInfoEndpoint: 'https://www.googleapis.com/oauth2/v2/userinfo',
};

/**
 * Google 사용자 정보 인터페이스
 */
export interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

/**
 * Google 인증 응답 인터페이스
 */
export interface GoogleAuthResponse {
  user: any;
  session: any;
  userInfo: GoogleUserInfo;
  isNewUser: boolean;
}

/**
 * Google 인증 에러 인터페이스
 */
export interface GoogleAuthError {
  code: string;
  message: string;
  details?: any;
}

/**
 * 보안 로깅 함수
 */
const secureLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    const logData = data ? { ...data } : {};
    // 민감한 정보 마스킹
    if (logData.token) logData.token = '***masked***';
    if (logData.access_token) logData.access_token = '***masked***';
    if (logData.id_token) logData.id_token = '***masked***';
    
    console[level](`🔐 [GOOGLE AUTH] ${message}`, logData);
  }
};

/**
 * 리다이렉트 URI 생성
 */
const makeRedirectUri = (): string => {
  return AuthSession.makeRedirectUri({
    scheme: 'mindmirror', // app.config.js의 scheme과 일치
    useProxy: true, // Expo 프록시 사용
  });
};

/**
 * Google 클라이언트 ID 유효성 검증
 */
const validateGoogleClientId = (): void => {
  const clientId = getGoogleClientId();
  
  if (!clientId || clientId === 'YOUR_GOOGLE_CLIENT_ID' || clientId.includes('YOUR_')) {
    throw new Error(
      `Google 클라이언트 ID가 설정되지 않았습니다. ` +
      `${Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web'} ` +
      `클라이언트 ID를 .env 파일에 설정해주세요.`
    );
  }
  
  secureLog('info', 'Google 클라이언트 ID 검증 완료', { 
    platform: Platform.OS,
    clientIdLength: clientId.length 
  });
};

/**
 * Google API에서 사용자 정보 가져오기
 */
const fetchGoogleUserInfo = async (accessToken: string): Promise<GoogleUserInfo> => {
  try {
    secureLog('info', 'Google 사용자 정보 요청 시작');
    
    const response = await fetch(GOOGLE_DISCOVERY.userInfoEndpoint, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Google 사용자 정보 요청 실패: ${response.status} ${response.statusText}`);
    }

    const userInfo: GoogleUserInfo = await response.json();
    
    // 필수 필드 검증
    if (!userInfo.email || !userInfo.id) {
      throw new Error('Google에서 필수 사용자 정보를 받을 수 없습니다.');
    }

    secureLog('info', 'Google 사용자 정보 수신 완료', {
      userId: userInfo.id,
      email: userInfo.email,
      verified: userInfo.verified_email,
    });

    return userInfo;
  } catch (error: any) {
    secureLog('error', 'Google 사용자 정보 요청 실패', { error: error.message });
    throw error;
  }
};

/**
 * Supabase에 프로필 저장/업데이트
 */
const upsertUserProfile = async (
  userId: string, 
  userInfo: GoogleUserInfo
): Promise<{ isNewUser: boolean }> => {
  try {
    secureLog('info', '사용자 프로필 저장 시작', { userId });

    // 기존 프로필 확인
    const { data: existingProfile, error: fetchError } = await supabase
      .from('profiles')
      .select('id, created_at')
      .eq('id', userId)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = row not found
      secureLog('error', '기존 프로필 조회 실패', { error: fetchError.message });
      throw fetchError;
    }

    const isNewUser = !existingProfile;
    const now = new Date().toISOString();

    // 프로필 데이터 준비
    const profileData = {
      id: userId,
      email: userInfo.email,
      full_name: userInfo.name,
      avatar_url: userInfo.picture,
      updated_at: now,
      ...(isNewUser && { created_at: now }), // 신규 사용자인 경우에만 created_at 설정
    };

    // 프로필 저장/업데이트
    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert(profileData, {
        onConflict: 'id',
        ignoreDuplicates: false,
      });

    if (upsertError) {
      secureLog('error', '프로필 저장 실패', { error: upsertError.message });
      throw upsertError;
    }

    secureLog('info', '프로필 저장 완료', { 
      userId, 
      isNewUser,
      fullName: userInfo.name 
    });

    return { isNewUser };
  } catch (error: any) {
    secureLog('error', '프로필 저장 과정에서 오류 발생', { error: error.message });
    throw error;
  }
};

/**
 * 메인 Google 로그인 함수
 */
export const signInWithGoogle = async (): Promise<GoogleAuthResponse> => {
  try {
    // 1. 환경 설정 검증
    validateGoogleClientId();
    
    const redirectUri = makeRedirectUri();
    secureLog('info', 'Google 로그인 시작', { 
      platform: Platform.OS,
      redirectUri,
      clientId: getGoogleClientId()?.slice(0, 20) + '...'
    });

    // 2. AuthRequest 생성
    const request = new AuthSession.AuthRequest({
      clientId: getGoogleClientId()!,
      scopes: GOOGLE_CONFIG.scopes,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      additionalParameters: GOOGLE_CONFIG.additionalParameters,
      extraParams: GOOGLE_CONFIG.customParameters,
    });

    // 3. OAuth 플로우 시작
    const result = await request.promptAsync(GOOGLE_DISCOVERY);
    
    secureLog('info', 'Google OAuth 응답 수신', { 
      type: result.type,
      hasCode: !!result.params?.code 
    });

    // 4. 사용자 취소 처리
    if (result.type === 'cancel') {
      throw {
        code: 'USER_CANCELLED',
        message: 'Google 로그인이 취소되었습니다.',
      } as GoogleAuthError;
    }

    // 5. 오류 처리
    if (result.type === 'error' || !result.params?.code) {
      throw {
        code: 'OAUTH_ERROR',
        message: result.params?.error_description || 'Google 로그인 중 오류가 발생했습니다.',
        details: result.params,
      } as GoogleAuthError;
    }

    // 6. 인증 코드를 액세스 토큰으로 교환
    const tokenResult = await AuthSession.exchangeCodeAsync(
      {
        clientId: getGoogleClientId()!,
        code: result.params.code,
        redirectUri,
        extraParams: {
          code_verifier: request.codeVerifier,
        },
      },
      GOOGLE_DISCOVERY
    );

    if (!tokenResult.accessToken) {
      throw {
        code: 'TOKEN_EXCHANGE_ERROR',
        message: '토큰 교환에 실패했습니다.',
      } as GoogleAuthError;
    }

    secureLog('info', '토큰 교환 완료');

    // 7. Google 사용자 정보 가져오기
    const userInfo = await fetchGoogleUserInfo(tokenResult.accessToken);

    // 8. Supabase 인증
    const { data: authData, error: authError } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: tokenResult.idToken || tokenResult.accessToken,
      access_token: tokenResult.accessToken,
    });

    if (authError || !authData.user) {
      secureLog('error', 'Supabase Google 인증 실패', { error: authError?.message });
      throw {
        code: 'SUPABASE_AUTH_ERROR',
        message: authError?.message || 'Supabase 인증에 실패했습니다.',
        details: authError,
      } as GoogleAuthError;
    }

    secureLog('info', 'Supabase 인증 성공', { userId: authData.user.id });

    // 9. 프로필 저장
    const { isNewUser } = await upsertUserProfile(authData.user.id, userInfo);

    secureLog('info', 'Google 로그인 전체 과정 완료', { 
      userId: authData.user.id,
      isNewUser 
    });

    return {
      user: authData.user,
      session: authData.session,
      userInfo,
      isNewUser,
    };

  } catch (error: any) {
    // 타입별 에러 처리
    if (error.code) {
      // 이미 GoogleAuthError 형태인 경우
      secureLog('error', 'Google 로그인 실패', { 
        code: error.code, 
        message: error.message 
      });
      throw error;
    } else {
      // 예상치 못한 에러
      const googleError: GoogleAuthError = {
        code: 'UNKNOWN_ERROR',
        message: error.message || 'Google 로그인 중 알 수 없는 오류가 발생했습니다.',
        details: error,
      };
      
      secureLog('error', 'Google 로그인 예상치 못한 오류', googleError);
      throw googleError;
    }
  }
};

/**
 * Google 로그인 사용 가능 여부 확인
 */
export const isGoogleSignInAvailable = (): boolean => {
  try {
    const clientId = getGoogleClientId();
    const isAvailable = !!(clientId && !clientId.includes('YOUR_'));
    
    secureLog('info', 'Google 로그인 사용 가능 여부 확인', { 
      isAvailable,
      platform: Platform.OS 
    });
    
    return isAvailable;
  } catch (error: any) {
    secureLog('warn', 'Google 로그인 사용 가능 여부 확인 실패', { error: error.message });
    return false;
  }
};

/**
 * Google 설정 정보 가져오기 (디버깅용)
 */
export const getGoogleConfig = () => {
  if (!__DEV__) return null;
  
  return {
    platform: Platform.OS,
    clientId: getGoogleClientId()?.slice(0, 10) + '...',
    redirectUri: makeRedirectUri(),
    scopes: GOOGLE_CONFIG.scopes,
  };
};

/**
 * Google 에러 메시지 한글화
 */
export const translateGoogleError = (error: GoogleAuthError): string => {
  const translations: Record<string, string> = {
    'USER_CANCELLED': 'Google 로그인이 취소되었습니다.',
    'OAUTH_ERROR': 'Google 인증 과정에서 오류가 발생했습니다.',
    'TOKEN_EXCHANGE_ERROR': 'Google 토큰 교환에 실패했습니다.',
    'SUPABASE_AUTH_ERROR': 'Supabase 인증에 실패했습니다.',
    'NETWORK_ERROR': '네트워크 연결을 확인해주세요.',
    'UNKNOWN_ERROR': '알 수 없는 오류가 발생했습니다.',
  };

  return translations[error.code] || error.message;
};