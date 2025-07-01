/**
 * Deep Link 핸들링 서비스
 * Google OAuth 완료 후 앱으로 복귀 처리
 */

import * as Linking from 'expo-linking';
import { supabase } from './supabase';

/**
 * Deep Link URL 파싱 및 인증 세션 처리
 */
export const handleDeepLink = async (url: string) => {
  try {
    console.log('🔗 [DEEP LINK] URL 수신:', url);

    // 앱 성공 콜백 처리 (웹에서 온 경우)
    if (url.includes('mindmirror://auth/success')) {
      console.log('🔗 [DEEP LINK] 웹에서 앱으로 리디렉션됨');
      
      // Supabase 세션 확인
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
      } else {
        // 잠깐 더 기다려보기
        await new Promise(resolve => setTimeout(resolve, 2000));
        const { data: retryData } = await supabase.auth.getSession();
        
        if (retryData.session && retryData.session.user) {
          return {
            success: true,
            user: retryData.session.user,
            session: retryData.session,
            source: 'web_redirect_delayed'
          };
        }
        
        return {
          success: false,
          error: '웹에서 로그인이 완료되지 않았습니다.',
        };
      }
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
        throw new Error(error_description || error);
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
          throw sessionError;
        }

        console.log('🔗 [DEEP LINK] Universal Link 로그인 성공:', data.user?.email);
        return {
          success: true,
          user: data.user,
          session: data.session,
        };
      }
    }

    // URL 파싱
    const parsed = Linking.parse(url);
    console.log('🔗 [DEEP LINK] 파싱된 URL:', parsed);

    // OAuth 콜백 처리 (기존 로직)
    if (parsed.path === '/auth/callback' || parsed.queryParams) {
      const { access_token, refresh_token, error, error_description } = parsed.queryParams || {};

      if (error) {
        console.error('🔗 [DEEP LINK] OAuth 에러:', error_description || error);
        throw new Error(error_description || error);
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
          throw sessionError;
        }

        console.log('🔗 [DEEP LINK] 로그인 성공:', data.user?.email);
        return {
          success: true,
          user: data.user,
          session: data.session,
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
        throw new Error(params.get('error_description') || error);
      }

      if (access_token && refresh_token) {
        console.log('🔗 [DEEP LINK] Fragment에서 토큰 추출 성공');
        
        const { data, error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });

        if (sessionError) throw sessionError;

        return {
          success: true,
          user: data.user,
          session: data.session,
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
