/**
 * 단순하고 안정적인 Google OAuth 구현
 * Production Ready Version
 */

import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

// 환경 변수에서 Google 클라이언트 ID 가져오기
const getGoogleClientId = (): string => {
  const config = Constants.expoConfig?.extra;
  
  if (Platform.OS === 'ios') {
    return config?.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
  } else if (Platform.OS === 'android') {
    return config?.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '';
  } else {
    return config?.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
  }
};

// Google OAuth 설정
const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  userInfoEndpoint: 'https://www.googleapis.com/oauth2/v2/userinfo',
};

/**
 * 간단한 Google 로그인 함수
 */
export const simpleGoogleSignIn = async () => {
  try {
    const clientId = getGoogleClientId();
    
    if (!clientId) {
      throw new Error('Google 클라이언트 ID가 설정되지 않았습니다.');
    }

    // 리다이렉트 URI 생성
    const redirectUri = AuthSession.makeRedirectUri({
      scheme: 'mindmirror',
    });

    console.log('🔍 [DEBUG] Redirect URI:', redirectUri);

    // 인증 요청 생성
    const request = new AuthSession.AuthRequest({
      clientId,
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      codeChallenge: undefined, // PKCE 비활성화
    });

    // 인증 세션 시작
    const result = await request.promptAsync(discovery);

    console.log('🔍 [DEBUG] Auth Result:', result);

    if (result.type === 'success') {
      // 인증 코드로 토큰 교환
      const tokenResponse = await AuthSession.exchangeCodeAsync(
        {
          clientId,
          code: result.params.code,
          redirectUri,
        },
        discovery
      );

      console.log('🔍 [DEBUG] Token Response:', tokenResponse);

      // 사용자 정보 가져오기
      const userInfoResponse = await fetch(discovery.userInfoEndpoint, {
        headers: {
          Authorization: `Bearer ${tokenResponse.accessToken}`,
        },
      });

      const userInfo = await userInfoResponse.json();
      console.log('🔍 [DEBUG] User Info:', userInfo);

      // Supabase 로그인
      const { data: authData, error: authError } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: tokenResponse.idToken || tokenResponse.accessToken,
      });

      if (authError) {
        console.error('Supabase 인증 오류:', authError);
        throw authError;
      }

      // 프로필 저장
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: authData.user.id,
            email: userInfo.email,
            full_name: userInfo.name,
            avatar_url: userInfo.picture,
            updated_at: new Date().toISOString(),
          });

        if (profileError) {
          console.warn('프로필 저장 오류:', profileError);
        }
      }

      return {
        user: authData.user,
        session: authData.session,
        userInfo,
        isNewUser: !authData.user?.email_confirmed_at, // 새 사용자 판정
      };
    } else {
      throw new Error(`인증이 취소되었습니다: ${result.type}`);
    }
  } catch (error) {
    console.error('Google 로그인 오류:', error);
    throw error;
  }
};

/**
 * 에러 메시지 번역
 */
export const getErrorMessage = (error: any): string => {
  if (error.message?.includes('클라이언트 ID')) {
    return '구글 로그인 설정에 문제가 있습니다. 앱을 다시 시작해주세요.';
  }
  if (error.message?.includes('취소')) {
    return '로그인이 취소되었습니다.';
  }
  if (error.message?.includes('네트워크')) {
    return '네트워크 연결을 확인해주세요.';
  }
  return '구글 로그인에 문제가 발생했습니다. 다시 시도해주세요.';
};
