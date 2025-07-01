/**
 * 간단한 Google OAuth 구현 (Supabase 네이티브 사용)
 * Deep Link를 통한 앱 복귀 지원
 */

import { supabase } from './supabase';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { createDeepLinkUrl } from './deepLinkService';

/**
 * Supabase 네이티브 Google OAuth 사용 (Deep Link 지원)
 */
export const signInWithGoogleSimple = async () => {
  try {
    console.log('🔐 [SIMPLE GOOGLE AUTH] 시작');

    // 웹 브라우저 세션 완료 설정
    WebBrowser.maybeCompleteAuthSession();

    // 플랫폼별 리디렉션 URL 설정
    const redirectUrl = Platform.select({
      ios: createDeepLinkUrl(),  // mindmirror://auth/callback
      android: createDeepLinkUrl(),  // mindmirror://auth/callback
      web: 'https://auvlucrqmglxjuvagsvw.supabase.co/auth/v1/callback',
      default: createDeepLinkUrl()
    });

    console.log('🔐 [SIMPLE GOOGLE AUTH] 리디렉션 URL:', redirectUrl);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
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

    console.log('🔐 [SIMPLE GOOGLE AUTH] OAuth URL 생성 성공');
    
    // 웹 브라우저 열기
    if (data.url) {
      const result = await WebBrowser.openBrowserAsync(data.url, {
        dismissButtonStyle: 'cancel',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
        controlsColor: '#4285f4',
        showTitle: false,
        enableBarCollapsing: false,
      });
      
      console.log('🔐 [SIMPLE GOOGLE AUTH] 브라우저 결과:', result.type);
      
      // 브라우저가 닫혔을 때의 처리
      if (result.type === 'cancel') {
        throw new Error('Google 로그인이 취소되었습니다.');
      }
      
      // Deep Link로 처리될 것이므로 여기서는 브라우저 상태만 반환
      return {
        type: 'browser_opened',
        message: 'Google 로그인 진행 중... 잠시 후 앱으로 돌아옵니다.'
      };
    }

    throw new Error('OAuth URL을 생성할 수 없습니다.');
  } catch (error: any) {
    console.error('🔐 [SIMPLE GOOGLE AUTH] 실패:', error.message);
    throw {
      message: error.message || 'Google 로그인 중 오류가 발생했습니다.',
      code: 'SIMPLE_GOOGLE_ERROR'
    };
  }
};
