/**
 * 공통 인증 타입 정의
 * 
 * Apple, Google 로그인과 기본 이메일 인증에서 공통으로 사용되는 타입들을 정의
 * 유지보수성과 타입 안전성을 위한 중앙집중식 타입 관리
 */

// OAuth 제공자 타입
export type OAuthProvider = 'google' | 'apple';

// 인증 에러 인터페이스 (기본)
export interface AuthError {
  message: string;
  status?: number | string;
  code?: string;
}

// 회원가입 데이터
export interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
}

// 로그인 데이터
export interface SignInData {
  email: string;
  password: string;
}

// 프로필 업데이트
export interface ProfileUpdate {
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  username?: string | null;
}

// 사용자 프로필 (데이터베이스 스키마와 일치)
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

// OAuth 로그인 응답 (공통)
export interface OAuthResponse {
  user: any; // Supabase User 타입
  session: any; // Supabase Session 타입
  isNewUser: boolean;
}

// OAuth 사용자 정보 (공통 필드)
export interface OAuthUserInfo {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

// Apple 사용자 정보 (Apple 특화)
export interface AppleUserInfo extends OAuthUserInfo {
  given_name?: string;
  family_name?: string;
}

// Google 사용자 정보 (Google 특화)
export interface GoogleUserInfo extends OAuthUserInfo {
  verified_email: boolean;
  given_name: string;
  family_name: string;
  locale: string;
}

// OAuth 에러 (공통)
export interface OAuthError extends AuthError {
  code: string;
  details?: any;
}

// Apple 특화 에러
export interface AppleAuthError extends OAuthError {
  code: 'ERR_REQUEST_CANCELED' | 'APPLE_AUTH_ERROR' | 'UNKNOWN_ERROR';
}

// Google 특화 에러
export interface GoogleAuthError extends OAuthError {
  code: 'USER_CANCELLED' | 'OAUTH_ERROR' | 'TOKEN_EXCHANGE_ERROR' | 
        'SUPABASE_AUTH_ERROR' | 'NETWORK_ERROR' | 'UNKNOWN_ERROR';
}

// 인증 상태
export type AuthState = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

// 인증 이벤트 타입
export type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED';

// 인증 상태 변경 콜백
export type AuthStateChangeCallback = (event: AuthEvent, session: any) => void;

// OAuth 제공자별 사용 가능성 체크 함수 타입
export type OAuthAvailabilityChecker = () => Promise<boolean> | boolean;

// 로그 레벨
export type LogLevel = 'info' | 'error' | 'warn';

// 보안 로깅 함수 타입
export type SecureLogger = (level: LogLevel, message: string, data?: any) => void;

// 환경 설정 타입
export interface AuthConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleClientIds: {
    web?: string;
    ios?: string;
    android?: string;
  };
  appleClientId?: string;
}

// 인증 서비스 인터페이스 (공통 메서드 정의)
export interface AuthService {
  signUp(data: SignUpData): Promise<{ user: any; session: any }>;
  signIn(data: SignInData): Promise<{ user: any; session: any }>;
  signInWithOAuth(provider: OAuthProvider): Promise<OAuthResponse>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<any>;
  getSession(): Promise<any>;
  resetPassword(email: string): Promise<void>;
  updateProfile(updates: ProfileUpdate): Promise<UserProfile>;
  getUserProfile(userId?: string): Promise<UserProfile>;
  onAuthStateChange(callback: AuthStateChangeCallback): { unsubscribe: () => void };
  isOAuthAvailable(provider: OAuthProvider): Promise<boolean>;
}