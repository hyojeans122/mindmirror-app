// MindMirror - Authentication Types
// v1.0 Production Ready

import { User, Session } from '@supabase/supabase-js';

// 기본 인증 데이터 타입
export interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface ProfileUpdate {
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  username?: string | null;
}

// 인증 응답 타입
export interface AuthResponse {
  user: User | null;
  session: Session | null;
}

export interface OAuthResponse extends AuthResponse {
  success: boolean;
  userInfo?: any;
  isNewUser?: boolean;
  message?: string;
}

// Google OAuth 관련 타입
export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture?: string;
  verified_email?: boolean;
  given_name?: string;
  family_name?: string;
  locale?: string;
}

export interface GoogleAuthResponse {
  user: User;
  session: Session;
  userInfo: GoogleUserInfo;
  isNewUser: boolean;
}

// 프로필 관련 타입
export interface UserProfile {
  id: string;
  email: string;
  full_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  username?: string | null;
  created_at: string;
  updated_at: string;
}

// 세션 저장 타입
export interface StoredSessionData {
  user: {
    id: string;
    email: string;
    full_name?: string | null;
    avatar_url?: string | null;
  };
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
    token_type: string;
  };
  timestamp: number;
}

// 인증 상태 타입
export type AuthState = 'authenticated' | 'unauthenticated' | 'loading';

// 인증 이벤트 타입
export type AuthEvent = 
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY';

// 인증 콜백 타입
export type AuthCallback = (event: AuthEvent, session: Session | null) => void; 