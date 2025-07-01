/**
 * 간단하고 안정적인 Google OAuth 구현
 * 브라우저 로그인 후 세션 상태 확인 방식
 */

import { supabase } from './supabase';
import * as WebBrowser from 'expo-web-browser';

/**
 * 안정적인 Google 로그인 (세션 폴링 방식)
 */
export const signInWithGoogleReliable = async () => {
  try {
    console.log('🔐 [RELIABLE GOOGLE AUTH] 시작');

    // 웹 브라우저 세션 완료 설정
    WebBrowser.maybeCompleteAuthSession();

    // Supabase OAuth 설정 (리디렉션 URL 명시)
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'https://mindmirror-seven.vercel.app/auth/callback',
        scopes: 'openid email profile',
        queryParams: {
          access_type: 'online',
          prompt: 'select_account'
        }
      }
    });

    if (error) {
      console.error('🔐 [RELIABLE GOOGLE AUTH] 에러:', error);
      throw error;
    }

    console.log('🔐 [RELIABLE GOOGLE AUTH] OAuth URL 생성 성공');
    
    if (!data.url) {
      throw new Error('OAuth URL을 생성할 수 없습니다.');
    }

    // 브라우저 열기
    console.log('🔐 [RELIABLE GOOGLE AUTH] 브라우저 열기');
    const browserResult = await WebBrowser.openBrowserAsync(data.url, {
      dismissButtonStyle: 'cancel',
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      controlsColor: '#4285f4',
      showTitle: false,
      enableBarCollapsing: false,
    });
    
    console.log('🔐 [RELIABLE GOOGLE AUTH] 브라우저 결과:', browserResult.type);
    
    // 사용자가 취소한 경우
    if (browserResult.type === 'cancel') {
      throw new Error('Google 로그인이 취소되었습니다.');
    }

    // 브라우저가 닫힌 후 세션 확인
    console.log('🔐 [RELIABLE GOOGLE AUTH] 세션 상태 확인 중...');
    
    // 잠깐 대기 후 세션 확인 (브라우저에서 로그인 처리 시간)
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 세션 상태 확인
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('🔐 [RELIABLE GOOGLE AUTH] 세션 확인 실패:', sessionError);
      throw sessionError;
    }

    if (sessionData.session && sessionData.session.user) {
      console.log('🔐 [RELIABLE GOOGLE AUTH] 로그인 성공:', sessionData.session.user.email);
      
      return {
        success: true,
        user: sessionData.session.user,
        session: sessionData.session,
        message: '로그인 성공!'
      };
    } else {
      // 세션이 없으면 잠깐 더 기다려보기
      console.log('🔐 [RELIABLE GOOGLE AUTH] 세션 대기 중...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const { data: retrySessionData } = await supabase.auth.getSession();
      
      if (retrySessionData.session && retrySessionData.session.user) {
        console.log('🔐 [RELIABLE GOOGLE AUTH] 지연 로그인 성공:', retrySessionData.session.user.email);
        
        return {
          success: true,
          user: retrySessionData.session.user,
          session: retrySessionData.session,
          message: '로그인 성공!'
        };
      } else {
        throw new Error('로그인이 완료되지 않았습니다. 다시 시도해주세요.');
      }
    }

  } catch (error: any) {
    console.error('🔐 [RELIABLE GOOGLE AUTH] 실패:', error.message);
    throw {
      message: error.message || 'Google 로그인 중 오류가 발생했습니다.',
      code: 'RELIABLE_GOOGLE_ERROR'
    };
  }
};

/**
 * 실시간 세션 상태 확인 (옵션)
 */
export const waitForGoogleSession = async (maxWaitTime = 10000) => {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitTime) {
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (sessionData.session && sessionData.session.user) {
      return {
        success: true,
        user: sessionData.session.user,
        session: sessionData.session
      };
    }
    
    // 1초 대기
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return {
    success: false,
    message: '로그인 시간이 초과되었습니다.'
  };
};
