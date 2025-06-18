// MindMirror Mobile - 공통 타입 정의

// 네비게이션 타입 export
export * from './navigation';

// 일기 관련 타입
export interface DiaryEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  entry_date: string; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
  is_analyzed?: boolean;
}

// AI 분석 관련 타입
export interface EmotionData {
  name: string;
  description: string;
}

export interface AIAnalysisResult {
  emotions: EmotionData[];
  summary: string;
  reflection: string;
  reflectionQuestions?: string[];
  encouragement: string;
}

// 사용자 프로필 타입
export interface UserProfile {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  email: string;
  username?: string | null;
  created_at: string;
  updated_at: string;
}

// 인증 관련 타입
export interface AuthError {
  message: string;
  status?: number;
}

export interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

// API 응답 타입
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// 감정 분석 통계 타입
export interface EmotionStats {
  emotion: string;
  count: number;
  percentage: number;
}

// 일기 통계 타입
export interface DiaryStats {
  totalDiaries: number;
  monthlyDiaries: number;
  streakDays: number;
  averageLength: number;
  topEmotions: EmotionStats[];
}

// 차트 데이터 타입
export interface ChartData {
  labels: string[];
  datasets: {
    data: number[];
    colors?: string[];
  }[];
}

// 설정 관련 타입
export interface AppSettings {
  notifications: boolean;
  theme: 'light' | 'dark' | 'system';
  fontSize: 'small' | 'medium' | 'large';
  language: 'ko' | 'en';
}

// 폼 상태 타입
export interface FormState {
  isSubmitting: boolean;
  isValid: boolean;
  errors: Record<string, string>;
}
