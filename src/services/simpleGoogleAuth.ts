/**
 * 간단한 Google OAuth 구현 (Supabase 네이티브 사용)
 * OAuth 2.0 정책 위반 문제 해결용
 */

import { supabase } from './supabase';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

/**
 * Supabase 네이티브 Google OAuth 사용
 */
export const signInWithGoogleSimple = async () => {
  try {
    console.log('🔐 [SIMPLE GOOGLE AUTH] 시작');

    // 웹 브라우저 세션 완료 설정
    WebBrowser.maybeCompleteAuthSession();

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: Platform.select({
          ios: 'mindmirror://auth/callback',
          android: 'mindmirror://auth/callback',
          web: 'https://auvlucrqmglxjuvagsvw.supabase.co/auth/v1/callback',
          default: 'https://auvlucrqmglxjuvagsvw.supabase.co/auth/v1/callback'
        }),
        scopes: 'openid email profile', // 최소 권한
        queryParams: {
          access_type: 'online',
          prompt: 'select_account'
        }
      }
    });

    if (error) {
      console.error('🔐 [SIMPLE GOOGLE AUTH] 에러:', error);
      throw error;
    }

    console.log('🔐 [SIMPLE GOOGLE AUTH] 성공');
    
    // 웹 브라우저 열기
    if (data.url) {
      const result = await WebBrowser.openBrowserAsync(data.url, {
        dismissButtonStyle: 'cancel',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
        controlsColor: '#4285f4'
      });
      
      console.log('🔐 [SIMPLE GOOGLE AUTH] 브라우저 결과:', result.type);
      return result;
    }

    return data;
  } catch (error: any) {
    console.error('🔐 [SIMPLE GOOGLE AUTH] 실패:', error.message);
    throw {
      message: error.message || 'Google 로그인 중 오류가 발생했습니다.',
      code: 'SIMPLE_GOOGLE_ERROR'
    };
  }
};
