/**
 * 간단하고 안정적인 Google OAuth 구현
 * 브라우저 로그인 후 세션 상태 확인 방식
 */

import { supabase } from './supabase';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

// 웹 브라우저 세션 완료 설정
WebBrowser.maybeCompleteAuthSession();

/**
 * 안정적인 Google 로그인 (Expo AuthSession 방식)
 */
export const signInWithGoogleReliable = async () => {
  try {
    console.log('🔐 [RELIABLE GOOGLE AUTH] 시작');

    // ✅ aserf 계정 기반 프록시 URL 생성
    const redirectUri = AuthSession.makeRedirectUri();
    
    console.log('🔐 [RELIABLE GOOGLE AUTH] Redirect URI:', redirectUri);
    // 결과: https://auth.expo.io/@aserf/mindmirror-app

    // Supabase OAuth 설정 (올바른 redirectTo 사용)
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUri, // ✅ 핵심: Expo 프록시 URL 사용
        scopes: 'openid email profile',
        queryParams: {
          access_type: 'online',
          prompt: 'select_account'
        }
      }
    });

    if (error) {
      console.error('🔐 [RELIABLE GOOGLE AUTH] OAuth 에러:', error);
      throw error;
    }

    console.log('🔐 [RELIABLE GOOGLE AUTH] OAuth URL 생성 성공');
    
    if (!data.url) {
      throw new Error('OAuth URL을 생성할 수 없습니다.');
    }

    // ✅ Expo AuthSession 방식으로 브라우저 열기
    console.log('🔐 [RELIABLE GOOGLE AUTH] 브라우저 열기:', data.url);
    const browserResult = await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectUri
    );
    
    console.log('🔐 [RELIABLE GOOGLE AUTH] 브라우저 결과:', browserResult);
    
    // 사용자가 취소한 경우
    if (browserResult.type === 'cancel') {
      return {
        success: false,
        message: 'Google 로그인이 취소되었습니다.',
        code: 'USER_CANCELLED'
      };
    }

    // ✅ URL에서 토큰 추출 및 세션 설정
    if (browserResult.type === 'success' && browserResult.url) {
      console.log('🔐 [RELIABLE GOOGLE AUTH] 성공 URL 수신:', browserResult.url);
      
      // URL 파라미터에서 토큰 추출
      const url = new URL(browserResult.url);
      const access_token = url.searchParams.get('access_token');
      const refresh_token = url.searchParams.get('refresh_token');
      const error_param = url.searchParams.get('error');
      
      if (error_param) {
        throw new Error(`OAuth 에러: ${error_param}`);
      }
      
      if (access_token && refresh_token) {
        console.log('🔐 [RELIABLE GOOGLE AUTH] 토큰 추출 성공');
        
        try {
          // Supabase 세션 설정
          const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token
          });
          
          if (sessionError) {
            console.error('🔐 [RELIABLE GOOGLE AUTH] 세션 설정 실패:', sessionError);
            throw sessionError;
          }
          
          console.log('🔐 [RELIABLE GOOGLE AUTH] 로그인 성공:', sessionData.user?.email);
          
          return {
            success: true,
            user: sessionData.user,
            session: sessionData.session,
            message: '로그인 성공!'
          };
        } catch (sessionError: any) {
          console.error('🔐 [RELIABLE GOOGLE AUTH] 세션 설정 예외:', sessionError);
          // 세션 설정 실패 시 fallback으로 계속 진행
        }
      }
    }

    // ✅ Auth 상태 변경 리스너로 세션 대기 (fallback)
    console.log('🔐 [RELIABLE GOOGLE AUTH] Auth 상태 변경 대기 중...');
    
         return new Promise((resolve) => {
       let unsubscribe: (() => void) | null = null;
       
       const timeout = setTimeout(() => {
         if (unsubscribe) unsubscribe();
         resolve({
           success: false,
           message: '로그인 처리 시간이 초과되었습니다. 다시 시도해주세요.',
           code: 'TIMEOUT'
         });
       }, 30000); // 30초로 연장

       // Auth 상태 변경 리스너
       const { data: { subscription } } = supabase.auth.onAuthStateChange(
         (event, session) => {
           console.log('🔐 [RELIABLE GOOGLE AUTH] Auth 상태 변경:', event, session?.user?.email);
           
           if (event === 'SIGNED_IN' && session?.user) {
             clearTimeout(timeout);
             if (unsubscribe) unsubscribe();
             resolve({
               success: true,
               user: session.user,
               session: session,
               message: '로그인 성공!'
             });
           } else if (event === 'TOKEN_REFRESHED' && session?.user) {
             // 토큰 갱신도 성공으로 처리
             clearTimeout(timeout);
             if (unsubscribe) unsubscribe();
             resolve({
               success: true,
               user: session.user,
               session: session,
               message: '로그인 성공!'
             });
           }
         }
       );
       
       unsubscribe = subscription.unsubscribe;
       
       // 현재 세션 즉시 확인 및 주기적 체크
       const checkCurrentSession = async () => {
         try {
           const { data: currentSession } = await supabase.auth.getSession();
           if (currentSession.session?.user) {
             clearTimeout(timeout);
             if (unsubscribe) unsubscribe();
             resolve({
               success: true,
               user: currentSession.session.user,
               session: currentSession.session,
               message: '로그인 성공!'
             });
             return true;
           }
         } catch (error) {
           console.log('🔐 [RELIABLE GOOGLE AUTH] 세션 확인 중 오류:', error);
         }
         return false;
       };
       
       // 즉시 확인
       checkCurrentSession();
       
       // 2초마다 세션 확인 (최대 15회 = 30초)
       let checkCount = 0;
       const sessionCheckInterval = setInterval(async () => {
         checkCount++;
         const sessionFound = await checkCurrentSession();
         if (sessionFound || checkCount >= 15) {
           clearInterval(sessionCheckInterval);
         }
       }, 2000);
     });

  } catch (error: any) {
    console.error('🔐 [RELIABLE GOOGLE AUTH] 실패:', error.message);
    
    return {
      success: false,
      message: error.message || 'Google 로그인 중 오류가 발생했습니다.',
      code: 'RELIABLE_GOOGLE_ERROR'
    };
  }
};

/**
 * 에러 메시지 번역
 */
export const getReliableErrorMessage = (error: any): string => {
  if (error.code === 'USER_CANCELLED') {
    return '로그인이 취소되었습니다.';
  }
  if (error.code === 'TIMEOUT') {
    return '로그인 처리 시간이 초과되었습니다. 다시 시도해주세요.';
  }
  if (error.message?.includes('네트워크')) {
    return '네트워크 연결을 확인해주세요.';
  }
  return '구글 로그인에 문제가 발생했습니다. 다시 시도해주세요.';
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
