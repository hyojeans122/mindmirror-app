// MindMirror - Authentication Constants
// v1.0 Production Ready

export const AUTH_CONFIG = {
  PASSWORD_MIN_LENGTH: 6,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PROFILE_UPDATE_THROTTLE: 1000, // ms
} as const;

export const AUTH_ERRORS = {
  "Email not confirmed": "이메일 인증을 완료해주세요. 회원가입 시 발송된 인증 이메일을 확인하세요.",
  "Invalid login credentials": "이메일 또는 비밀번호가 잘못되었습니다.",
  "User not found": "등록되지 않은 이메일입니다.",
  "Password is too weak": "비밀번호가 너무 약합니다. 6자 이상 입력해주세요.",
  "Email already registered": "이미 가입된 이메일입니다.",
  "Unable to validate email address: invalid format": "유효하지 않은 이메일 형식입니다.",
  "Database error saving new user": "사용자 정보 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
  "signup_disabled": "회원가입이 일시적으로 비활성화되었습니다.",
  "too_many_requests": "너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.",
  "rate_limit_exceeded": "로그인 시도 횟수를 초과했습니다. 잠시 후 다시 시도해주세요.",
} as const;

export const OAUTH_PROVIDERS = {
  GOOGLE: 'google',
  APPLE: 'apple',
} as const;

export type OAuthProvider = typeof OAUTH_PROVIDERS[keyof typeof OAUTH_PROVIDERS]; 