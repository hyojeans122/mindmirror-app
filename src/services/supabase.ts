import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// MindMirror Mobile App - Supabase 클라이언트 설정
// 웹 MVP와 동일한 데이터베이스 사용
// React Native와 웹 환경 모두 지원

// 플랫폼별 환경변수 로딩
const getSupabaseConfig = () => {
  // 웹 환경에서는 REACT_APP_ 접두사 사용
  if (typeof window !== 'undefined') {
    return {
      url: process.env.REACT_APP_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL,
      anonKey: process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
    };
  }
  
  // 모바일 환경에서는 Constants와 process.env 모두 시도
  return {
    url: Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_URL || 
         Constants.manifest?.extra?.EXPO_PUBLIC_SUPABASE_URL ||
         process.env.EXPO_PUBLIC_SUPABASE_URL,
    anonKey: Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY || 
             Constants.manifest?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
             process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  };
};

const { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY } = getSupabaseConfig();

// 환경 변수 검증
if (!SUPABASE_URL) {
  console.error('❌ Supabase URL이 설정되지 않음');
  throw new Error('SUPABASE_URL 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.');
}

if (!SUPABASE_ANON_KEY) {
  console.error('❌ Supabase Anon Key가 설정되지 않음');
  throw new Error('SUPABASE_ANON_KEY 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.');
}

// 플랫폼별 저장소 설정
const getAuthStorage = () => {
  // 웹 환경에서는 localStorage 사용
  if (typeof window !== 'undefined' && window.localStorage) {
    return undefined; // 기본값 (localStorage)
  }
  
  // 모바일 환경에서는 AsyncStorage 사용
  return AsyncStorage;
};

// 플랫폼별 최적화된 Supabase 클라이언트
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // 플랫폼별 저장소 설정
    storage: getAuthStorage(),
    // 세션 지속성 - 로그인 상태 유지
    persistSession: true,
    // 자동 토큰 갱신
    autoRefreshToken: true,
    // 웹에서는 URL 감지 활성화, 모바일에서는 비활성화
    detectSessionInUrl: typeof window !== 'undefined',
    // 개발 중에만 디버그 활성화
    debug: __DEV__,
  },
  global: {
    headers: {
      'x-client-info': `mindmirror-${typeof window !== 'undefined' ? 'web' : 'mobile'}@1.0.0`
    }
  },
  // 연결 재시도 설정
  realtimeThrottle: 10000, // 10초마다 한 번만 실시간 연결 시도
});

// 개발 환경에서 연결 테스트
if (__DEV__) {
  console.log('🔗 Supabase 연결 정보:', {
    url: SUPABASE_URL,
    hasAnonKey: !!SUPABASE_ANON_KEY,
    anonKeyPrefix: SUPABASE_ANON_KEY?.substring(0, 20) + '...',
    platform: typeof window !== 'undefined' ? 'web' : 'mobile',
    storage: typeof window !== 'undefined' ? 'localStorage' : 'AsyncStorage'
  });
  
  supabase.auth.onAuthStateChange((event, session) => {
    console.log('🔐 Auth state changed:', event, {
      userId: session?.user?.id,
      email: session?.user?.email,
      emailConfirmed: session?.user?.email_confirmed_at,
      platform: typeof window !== 'undefined' ? 'web' : 'mobile'
    });
  });
}
