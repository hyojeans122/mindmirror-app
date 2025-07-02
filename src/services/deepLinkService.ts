/**
 * Deep Link 핸들링 서비스
 * Google OAuth 완료 후 앱으로 복귀 처리
 * Expo AuthSession + Supabase OAuth 지원
 */

import * as Linking from 'expo-linking';
import { supabase } from './supabase';

/**
 * Deep Link URL 파싱 및 인증 세션 처리
 */
export const handleDeepLink = async (url: string) => {
  try {
    console.log('🔗 [DEEP LINK] URL 수신:', url);

    // ✅ Expo AuthSession 프록시 URL 처리 (@aserf/mindmirror-app)
    if (url.includes('auth.expo.io') && url.includes('aserf/mindmirror-app')) {
      console.log('🔗 [DEEP LINK] Expo AuthSession 프록시 URL 감지');
      
      // URL에서 토큰 추출
      const urlObj = new URL(url);
      const access_token = urlObj.searchParams.get('access_token');
      const refresh_token = urlObj.searchParams.get('refresh_token');
      const error = urlObj.searchParams.get('error');
      const error_description = urlObj.searchParams.get('error_description');

      if (error) {
        console.error('🔗 [DEEP LINK] OAuth 에러:', error_description || error);
        return {
          success: false,
          error: error_description || error,
        };
      }

      if (access_token && refresh_token) {
        console.log('🔗 [DEEP LINK] Expo 프록시에서 토큰 수신');
        
        // Supabase 세션 설정
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });

        if (sessionError) {
          console.error('🔗 [DEEP LINK] 세션 설정 실패:', sessionError);
          return {
            success: false,
            error: '세션 설정 중 오류가 발생했습니다.',
          };
        }

        console.log('🔗 [DEEP LINK] Expo 프록시 로그인 성공:', data.user?.email);
        return {
          success: true,
          user: data.user,
          session: data.session,
          source: 'expo_proxy'
        };
      }
    }

    // 기존 웹 리디렉션 처리 (fallback)
    if (url.includes('mindmirror://auth/success')) {
      console.log('🔗 [DEEP LINK] 웹에서 앱으로 리디렉션됨');
      
      // ✅ 세션 확인 재시도 로직 강화
      const maxRetries = 5;
      let retryCount = 0;
      
      while (retryCount < maxRetries) {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('🔗 [DEEP LINK] 세션 확인 실패:', sessionError);
          return {
            success: false,
            error: '세션 확인 중 오류가 발생했습니다.',
          };
        }

        if (sessionData.session && sessionData.session.user) {
          console.log('🔗 [DEEP LINK] 웹 로그인 성공 확인:', sessionData.session.user.email);
          return {
            success: true,
            user: sessionData.session.user,
            session: sessionData.session,
            source: 'web_redirect'
          };
        }
        
        retryCount++;
        console.log(`🔗 [DEEP LINK] 세션 확인 재시도 ${retryCount}/${maxRetries}`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      return {
        success: false,
        error: '웹에서 로그인이 완료되지 않았습니다.',
      };
    }

    // Universal Links 처리
    if (url.includes('mindmirror-seven.vercel.app/auth/callback')) {
      console.log('🔗 [DEEP LINK] Universal Link 감지');
      
      // URL에서 쿼리 파라미터 추출
      const urlObj = new URL(url);
      const access_token = urlObj.searchParams.get('access_token');
      const refresh_token = urlObj.searchParams.get('refresh_token');
      const error = urlObj.searchParams.get('error');
      const error_description = urlObj.searchParams.get('error_description');

      if (error) {
        console.error('🔗 [DEEP LINK] OAuth 에러:', error_description || error);
        return {
          success: false,
          error: error_description || error,
        };
      }

      if (access_token && refresh_token) {
        console.log('🔗 [DEEP LINK] Universal Link 토큰 수신');
        
        // Supabase 세션 설정
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });

        if (sessionError) {
          console.error('🔗 [DEEP LINK] 세션 설정 실패:', sessionError);
          return {
            success: false,
            error: '세션 설정 중 오류가 발생했습니다.',
          };
        }

        console.log('🔗 [DEEP LINK] Universal Link 로그인 성공:', data.user?.email);
        return {
          success: true,
          user: data.user,
          session: data.session,
          source: 'universal_link'
        };
      }
    }

    // URL 파싱 (기존 로직)
    const parsed = Linking.parse(url);
    console.log('🔗 [DEEP LINK] 파싱된 URL:', parsed);

    // OAuth 콜백 처리 (기존 로직)
    if (parsed.path === '/auth/callback' || parsed.queryParams) {
      const { access_token, refresh_token, error, error_description } = parsed.queryParams || {};

      if (error) {
        console.error('🔗 [DEEP LINK] OAuth 에러:', error_description || error);
        return {
          success: false,
          error: error_description || error,
        };
      }

      if (access_token && refresh_token) {
        console.log('🔗 [DEEP LINK] 토큰 수신, Supabase 세션 설정 중...');
        
        // Supabase 세션 설정
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token: access_token as string,
          refresh_token: refresh_token as string,
        });

        if (sessionError) {
          console.error('🔗 [DEEP LINK] 세션 설정 실패:', sessionError);
          return {
            success: false,
            error: '세션 설정 중 오류가 발생했습니다.',
          };
        }

        console.log('🔗 [DEEP LINK] 로그인 성공:', data.user?.email);
        return {
          success: true,
          user: data.user,
          session: data.session,
          source: 'query_params'
        };
      }
    }

    // Fragment에서 토큰 추출 (alternative)
    if (url.includes('#')) {
      const fragment = url.split('#')[1];
      const params = new URLSearchParams(fragment);
      
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      const error = params.get('error');

      if (error) {
        return {
          success: false,
          error: params.get('error_description') || error,
        };
      }

      if (access_token && refresh_token) {
        console.log('🔗 [DEEP LINK] Fragment에서 토큰 추출 성공');
        
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });

        if (sessionError) {
          return {
            success: false,
            error: '세션 설정 중 오류가 발생했습니다.',
          };
        }

        return {
          success: true,
          user: data.user,
          session: data.session,
          source: 'fragment'
        };
      }
    }

    console.log('🔗 [DEEP LINK] 처리할 인증 정보 없음');
    return { success: false, message: '인증 정보가 없습니다.' };

  } catch (error: any) {
    console.error('🔗 [DEEP LINK] 처리 실패:', error.message);
    return {
      success: false,
      error: error.message || '딥링크 처리 중 오류가 발생했습니다.',
    };
  }
};

/**
 * Deep Link 리스너 설정
 */
export const setupDeepLinkListener = (callback: (result: any) => void) => {
  // 앱이 실행 중일 때 들어오는 링크 처리
  const handleUrl = async (event: { url: string }) => {
    const result = await handleDeepLink(event.url);
    callback(result);
  };

  // 리스너 등록
  const subscription = Linking.addEventListener('url', handleUrl);

  // 앱이 닫힌 상태에서 링크로 열렸을 때 처리
  Linking.getInitialURL().then(async (url) => {
    if (url) {
      console.log('🔗 [DEEP LINK] 초기 URL:', url);
      const result = await handleDeepLink(url);
      callback(result);
    }
  });

  return subscription;
};

/**
 * Deep Link URL 생성 - Universal Links 사용
 */
export const createDeepLinkUrl = (path: string = '') => {
  // Universal Links 사용 (Google OAuth 호환)
  return `https://mindmirror-seven.vercel.app/auth/callback${path}`;
};
