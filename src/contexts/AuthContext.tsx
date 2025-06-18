// MindMirror Mobile - 인증 컨텍스트
// 웹 MVP의 인증 상태 관리를 React Native에 최적화

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { getUserProfile } from '../services/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 프로필 타입 정의
interface Profile {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  email: string;
  username?: string | null;
  created_at: string;
  updated_at: string;
}

// 인증 컨텍스트 타입
interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  initialized: false,
  signOut: async () => {},
  refreshProfile: async () => {},
});

// useAuth 훅
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

// 인증 컨텍스트 프로바이더
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  // 보안 로깅
  const authLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
    if (__DEV__) {
      console[level](`🔐 [AUTH_CONTEXT] ${message}`, data);
    }
  };

  // 프로필 정보 새로고침
  const refreshProfile = async () => {
    try {
      if (!user) {
        setProfile(null);
        return;
      }
      
      authLog('info', '프로필 새로고침 시작', { userId: user.id });
      const profileData = await getUserProfile(user.id);
      setProfile(profileData);
      authLog('info', '프로필 새로고침 완료');
    } catch (error: any) {
      authLog('error', '프로필 새로고침 실패', error);
      setProfile(null);
    }
  };

  // 로그아웃 처리
  const handleSignOut = async () => {
    try {
      authLog('info', '로그아웃 시작');
      
      const { error } = await supabase.auth.signOut();
      if (error) {
        authLog('error', '로그아웃 에러', error);
        throw error;
      }

      // 상태 초기화
      setUser(null);
      setSession(null);
      setProfile(null);

      // 플랫폼별 저장소 정리
      try {
        // 웹 환경인지 확인
        if (typeof window !== 'undefined' && window.localStorage) {
          // 웹 환경: localStorage 사용
          localStorage.removeItem('user_preferences');
          localStorage.removeItem('app_settings');
          localStorage.removeItem('cached_diaries');
          authLog('info', '웹 localStorage 정리 완료');
        } else {
          // 모바일 환경: AsyncStorage 사용
          await AsyncStorage.multiRemove([
            'user_preferences',
            'app_settings',
            'cached_diaries'
          ]);
          authLog('info', 'AsyncStorage 정리 완료');
        }
      } catch (storageError: any) {
        authLog('warn', '저장소 정리 실패', storageError);
        // 저장소 정리 실패는 로그아웃 자체를 실패시키지 않음
      }

      authLog('info', '로그아웃 완료');
    } catch (error: any) {
      authLog('error', '로그아웃 실패', error);
      throw error;
    }
  };

  // 사용자 정보 변경 시 프로필 새로고침
  useEffect(() => {
    if (user && initialized) {
      refreshProfile();
    } else if (!user) {
      setProfile(null);
    }
  }, [user, initialized]);

  // 인증 상태 초기화 및 리스너 설정
  useEffect(() => {
    let isMounted = true;

    // 초기 세션 로드
    const loadSession = async () => {
      try {
        authLog('info', '초기 세션 로드 시작');
        
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          authLog('error', '세션 로드 에러', error);
          throw error;
        }
        
        if (isMounted) {
          if (currentSession) {
            authLog('info', '기존 세션 발견', { userId: currentSession.user.id });
            setSession(currentSession);
            setUser(currentSession.user);
          } else {
            authLog('info', '기존 세션 없음');
            setSession(null);
            setUser(null);
          }
          setLoading(false);
          setInitialized(true);
        }
      } catch (error: any) {
        authLog('error', '세션 로드 실패', error);
        if (isMounted) {
          setSession(null);
          setUser(null);
          setLoading(false);
          setInitialized(true);
        }
      }
    };

    // 인증 상태 변경 리스너 설정
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      authLog('info', '인증 상태 변경', { event, userId: newSession?.user?.id });
      
      if (isMounted) {
        setSession(newSession);
        setUser(newSession?.user || null);
        setLoading(false);
        
        if (!initialized) {
          setInitialized(true);
        }
      }
    });

    loadSession();

    // 정리 함수
    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [initialized]);

  // 앱이 포그라운드로 돌아올 때 세션 새로고침 (React Native 최적화)
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const refreshSessionOnForeground = async () => {
      if (user && initialized) {
        try {
          authLog('info', '포그라운드 세션 새로고침', user?.id);
          
          // 디바운스: 너무 자주 호출되지 않도록 제한
          clearTimeout(timeoutId);
          timeoutId = setTimeout(async () => {
            const { data: { session: currentSession } } = await supabase.auth.getSession();
            
            // 세션이 실제로 다를 때만 업데이트
            if (currentSession && currentSession.access_token !== session?.access_token) {
              authLog('info', '포그라운드 세션 업데이트');
              setSession(currentSession);
              setUser(currentSession.user);
            }
          }, 1000); // 1초 디바운스
        } catch (error: any) {
          authLog('error', '포그라운드 세션 새로고침 실패', error);
        }
      }
    };

    // 초기화 완료 후에만 실행
    if (initialized && user) {
      refreshSessionOnForeground();
    }

    return () => {
      clearTimeout(timeoutId);
    };
  }, [user?.id, initialized]); // session 의존성 제거로 무한 루프 방지

  // 초기화 완료 전까지 로딩 화면 표시
  if (!initialized) {
    return null; // 실제 앱에서는 로딩 컴포넌트 표시
  }

  const contextValue: AuthContextType = {
    user,
    session,
    profile,
    loading,
    initialized,
    signOut: handleSignOut,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// 인증이 필요한 컴포넌트를 감싸는 HOC
export const withAuth = <P extends object>(Component: React.ComponentType<P>) => {
  return (props: P) => {
    const { user, loading } = useAuth();
    
    if (loading) {
      return null; // 로딩 컴포넌트
    }
    
    if (!user) {
      return null; // 로그인 화면으로 리다이렉트
    }
    
    return <Component {...props} />;
  };
};

// 인증 상태 확인 훅
export const useAuthState = () => {
  const { user, loading, initialized } = useAuth();
  
  return {
    isAuthenticated: !!user,
    isLoading: loading || !initialized,
    user,
  };
};
