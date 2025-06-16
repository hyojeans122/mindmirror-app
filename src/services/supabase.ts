import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// MindMirror Mobile App - Supabase 클라이언트 설정
// 웹 MVP와 동일한 데이터베이스 사용
// React Native 환경에 최적화된 설정

const SUPABASE_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// 환경 변수 검증
if (!SUPABASE_URL) {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.');
}

if (!SUPABASE_ANON_KEY) {
  throw new Error('EXPO_PUBLIC_SUPABASE_ANON_KEY 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.');
}

// React Native 환경에 최적화된 Supabase 클라이언트
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // 세션 지속성 - AsyncStorage를 통한 로그인 상태 유지
    persistSession: true,
    // 자동 토큰 갱신 - 빈도 제한
    autoRefreshToken: true,
    // React Native에서는 URL 감지 비활성화
    detectSessionInUrl: false,
    // 토큰 갱신 임계값 - 만료 10분 전에 갱신 (기본값: 60초)
    refreshThreshold: 600,
    // 개발 중에만 디버그 활성화
    debug: false, // 로그 과다 생성 방지
  },
  global: {
    headers: {
      'x-client-info': 'mindmirror-mobile@1.0.0'
    }
  },
  // 연결 재시도 설정
  realtimeThrottle: 10000, // 10초마다 한 번만 실시간 연결 시도
});

// 개발 환경에서 연결 테스트
if (__DEV__) {
  supabase.auth.onAuthStateChange((event, session) => {
    console.log('🔐 Auth state changed:', event, session?.user?.email);
  });
}
