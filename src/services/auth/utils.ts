// MindMirror - Authentication Utils
// v1.0 Production Ready

import { AUTH_CONFIG, AUTH_ERRORS } from './constants';

// 보안 로깅 함수
export const secureLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    console[level](`🔐 [AUTH] ${message}`, data);
  }
};

// 에러 메시지 한글화
export const translateAuthError = (errorMessage: string): string => {
  return AUTH_ERRORS[errorMessage as keyof typeof AUTH_ERRORS] || errorMessage;
};

// 이메일 형식 검증
export const validateEmail = (email: string): boolean => {
  return AUTH_CONFIG.EMAIL_REGEX.test(email);
};

// 비밀번호 강도 검증
export const validatePassword = (password: string): { isValid: boolean; message?: string } => {
  if (password.length < AUTH_CONFIG.PASSWORD_MIN_LENGTH) {
    return { 
      isValid: false, 
      message: `비밀번호는 ${AUTH_CONFIG.PASSWORD_MIN_LENGTH}자 이상이어야 합니다.` 
    };
  }
  return { isValid: true };
};

// 이메일 정규화 (소문자 변환 및 공백 제거)
export const normalizeEmail = (email: string): string => {
  return email.toLowerCase().trim();
};

// 이름 정규화 (앞뒤 공백 제거)
export const normalizeName = (name: string): string => {
  return name.trim();
};

// 에러 객체 표준화
export interface AuthError {
  message: string;
  status?: number;
}

export const createAuthError = (message: string, status?: number): AuthError => {
  return {
    message: translateAuthError(message),
    status,
  };
};

// 재시도 로직을 위한 유틸리티
export const retry = async <T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      secureLog('warn', `재시도 ${i + 1}/${maxRetries}`, { error: error.message });
      
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}; 