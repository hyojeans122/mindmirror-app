import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { getUserProfile } from '../services/auth';

// 🔐 사용자 검증 상태 타입 정의
export interface UserValidationState {
  isAuthenticated: boolean;           // Supabase 인증 상태
  hasProfile: boolean;               // profiles 테이블에 레코드 존재 여부  
  profileData: any | null;           // 프로필 데이터
  userId: string | null;             // 사용자 ID
  isLoading: boolean;                // 검증 진행 중
  error: string | null;              // 오류 메시지
  isValidated: boolean;              // 완전 검증 완료 (인증 + 프로필 모두 OK)
}

// 🔐 사용자 검증 결과 타입
export interface ValidationResult {
  success: boolean;
  error?: string;
  code?: 'NO_AUTH' | 'NO_PROFILE' | 'PROFILE_ERROR' | 'SUCCESS';
}

/**
 * 🔐 useUserValidation Hook
 * 
 * 사용자 인증 상태와 프로필 존재 여부를 종합적으로 검증하는 훅
 * 
 * @returns {UserValidationState & { validateUser: () => Promise<ValidationResult> }}
 * 
 * 사용 예시:
 * ```typescript
 * const { isValidated, validateUser, error } = useUserValidation();
 * 
 * // 일기 작성 전 검증
 * const result = await validateUser();
 * if (!result.success) {
 *   // 오류 처리
 * }
 * ```
 */
export const useUserValidation = () => {
  const [state, setState] = useState<UserValidationState>({
    isAuthenticated: false,
    hasProfile: false,
    profileData: null,
    userId: null,
    isLoading: true,
    error: null,
    isValidated: false,
  });

  // 🔍 사용자 검증 실행 함수
  const validateUser = useCallback(async (): Promise<ValidationResult> => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // 1️⃣ Supabase 인증 상태 확인
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        setState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: `인증 확인 실패: ${authError.message}`,
          isAuthenticated: false,
          isValidated: false
        }));
        return { 
          success: false, 
          error: '사용자 인증을 확인할 수 없습니다.',
          code: 'NO_AUTH'
        };
      }

      if (!user) {
        setState(prev => ({ 
          ...prev, 
          isLoading: false,
          error: '로그인이 필요합니다.',
          isAuthenticated: false,
          isValidated: false
        }));
        return { 
          success: false, 
          error: '로그인이 필요합니다.',
          code: 'NO_AUTH'
        };
      }

      // 2️⃣ 프로필 존재 여부 확인
      try {
        const profileData = await getUserProfile(user.id);
        
        if (!profileData) {
          setState(prev => ({ 
            ...prev, 
            isLoading: false,
            isAuthenticated: true,
            userId: user.id,
            hasProfile: false,
            profileData: null,
            error: '사용자 프로필이 생성되지 않았습니다.',
            isValidated: false
          }));
          return { 
            success: false, 
            error: '사용자 프로필을 찾을 수 없습니다. 다시 로그인해 주세요.',
            code: 'NO_PROFILE'
          };
        }

        // 3️⃣ 검증 성공
        setState(prev => ({ 
          ...prev, 
          isLoading: false,
          isAuthenticated: true,
          hasProfile: true,
          profileData,
          userId: user.id,
          error: null,
          isValidated: true
        }));

        return { success: true, code: 'SUCCESS' };

      } catch (profileError: any) {
        setState(prev => ({ 
          ...prev, 
          isLoading: false,
          isAuthenticated: true,
          userId: user.id,
          hasProfile: false,
          error: `프로필 조회 실패: ${profileError.message}`,
          isValidated: false
        }));
        return { 
          success: false, 
          error: '프로필 정보를 불러올 수 없습니다.',
          code: 'PROFILE_ERROR'
        };
      }

    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        isLoading: false,
        error: `검증 실패: ${error.message}`,
        isValidated: false
      }));
      return { 
        success: false, 
        error: '사용자 검증 중 오류가 발생했습니다.',
        code: 'PROFILE_ERROR'
      };
    }
  }, []);

  // 🔄 컴포넌트 마운트 시 자동 검증
  useEffect(() => {
    validateUser();
  }, [validateUser]);

  // 🔄 인증 상태 변경 감지
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          // 로그인/토큰 갱신 시 재검증
          await validateUser();
        } else if (event === 'SIGNED_OUT') {
          // 로그아웃 시 상태 초기화
          setState({
            isAuthenticated: false,
            hasProfile: false,
            profileData: null,
            userId: null,
            isLoading: false,
            error: null,
            isValidated: false,
          });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [validateUser]);

  return {
    ...state,
    validateUser,
    // 🔧 편의 메서드들
    refresh: validateUser,
    reset: () => setState({
      isAuthenticated: false,
      hasProfile: false,
      profileData: null,
      userId: null,
      isLoading: false,
      error: null,
      isValidated: false,
    })
  };
};

export default useUserValidation; 