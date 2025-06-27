# 🔌 MindMirror API 명세서

## 📋 개요
이 문서는 MindMirror 모바일 앱에서 사용하는 모든 API 엔드포인트와 데이터 구조를 정의합니다.

---

## 🏗️ 백엔드 아키텍처

### **Supabase 스택**
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Authentication**: Supabase Auth (이메일/패스워드 + OAuth)
- **Storage**: Supabase Storage (프로필 이미지 등)
- **Real-time**: Supabase Realtime (실시간 동기화)

### **프로젝트 정보**
- **프로젝트 ID**: `auvlucrqmglxjuvagsvw`
- **대시보드 URL**: https://app.supabase.com/project/auvlucrqmglxjuvagsvw
- **API URL**: `https://auvlucrqmglxjuvagsvw.supabase.co`

### **외부 API**
- **OpenAI API**: GPT-3.5-turbo를 통한 감정 분석
- **Google OAuth**: 소셜 로그인

---

## 🗄️ 데이터베이스 스키마

### **1. auth.users** (Supabase 기본 테이블)
```sql
-- Supabase에서 자동 관리되는 사용자 인증 테이블
users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  encrypted_password VARCHAR,
  email_confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **2. profiles** (사용자 프로필)
```sql
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  birth_date DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  timezone TEXT DEFAULT 'Asia/Seoul',
  language TEXT DEFAULT 'ko',
  notification_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS 정책
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
```

### **3. diaries** (일기 데이터)
```sql
CREATE TABLE diaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL CHECK (length(title) <= 100),
  content TEXT NOT NULL CHECK (length(content) <= 5000),
  entry_date DATE NOT NULL,
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 5),
  emotions JSONB DEFAULT '{}',
  ai_analysis JSONB DEFAULT '{}',
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- 중복 방지: 같은 날짜에 하나의 일기만
  UNIQUE(user_id, entry_date)
);

-- 인덱스
CREATE INDEX idx_diaries_user_date ON diaries(user_id, entry_date DESC);
CREATE INDEX idx_diaries_emotions ON diaries USING gin(emotions);

-- RLS 정책
ALTER TABLE diaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own diaries" ON diaries
  FOR ALL USING (auth.uid() = user_id);
```

### **4. emotion_trends** (감정 트렌드 캐시)
```sql
CREATE TABLE emotion_trends (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_type TEXT CHECK (period_type IN ('daily', 'weekly', 'monthly')) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  avg_mood_score DECIMAL(3,2),
  emotion_summary JSONB DEFAULT '{}',
  insights JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, period_type, period_start)
);

-- RLS 정책
ALTER TABLE emotion_trends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own trends" ON emotion_trends
  FOR SELECT USING (auth.uid() = user_id);
```

---

## 🔐 인증 API

### **회원가입**
```typescript
// POST /auth/v1/signup
interface SignUpRequest {
  email: string;
  password: string;
  data: {
    username: string;
    full_name?: string;
  };
}

interface SignUpResponse {
  user: User | null;
  session: Session | null;
  error?: AuthError;
}
```

### **로그인**
```typescript
// POST /auth/v1/token?grant_type=password
interface SignInRequest {
  email: string;
  password: string;
}

interface SignInResponse {
  user: User | null;
  session: Session | null;
  error?: AuthError;
}
```

### **Google OAuth**
```typescript
// POST /auth/v1/token?grant_type=id_token
interface GoogleSignInRequest {
  provider: 'google';
  id_token: string;
}

interface OAuthResponse {
  user: User | null;
  session: Session | null;
  error?: AuthError;
}
```

### **로그아웃**
```typescript
// POST /auth/v1/logout
interface SignOutResponse {
  error?: AuthError;
}
```

---

## 👤 프로필 API

### **프로필 조회**
```typescript
// GET /rest/v1/profiles?id=eq.{user_id}
interface GetProfileResponse {
  id: string;
  username: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
  phone: string | null;
  birth_date: string | null;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  timezone: string;
  language: string;
  notification_enabled: boolean;
  created_at: string;
  updated_at: string;
}
```

### **프로필 생성/수정**
```typescript
// POST/PATCH /rest/v1/profiles
interface UpsertProfileRequest {
  id: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
  phone?: string;
  birth_date?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  timezone?: string;
  language?: string;
  notification_enabled?: boolean;
}

interface UpsertProfileResponse {
  data: Profile[];
  error?: PostgrestError;
}
```

---

## 📝 일기 API

### **일기 작성**
```typescript
// POST /rest/v1/diaries
interface CreateDiaryRequest {
  title: string;
  content: string;
  entry_date: string; // YYYY-MM-DD 형식
  tags?: string[];
}

interface CreateDiaryResponse {
  data: Diary[];
  error?: PostgrestError;
}
```

### **일기 목록 조회**
```typescript
// GET /rest/v1/diaries?user_id=eq.{user_id}&order=entry_date.desc
interface GetDiariesParams {
  user_id: string;
  limit?: number;
  offset?: number;
  start_date?: string;
  end_date?: string;
  order?: 'entry_date.desc' | 'entry_date.asc' | 'created_at.desc';
}

interface GetDiariesResponse {
  data: Diary[];
  error?: PostgrestError;
  count?: number;
}
```

### **일기 상세 조회**
```typescript
// GET /rest/v1/diaries?id=eq.{diary_id}
interface GetDiaryResponse {
  data: Diary[];
  error?: PostgrestError;
}
```

### **일기 수정**
```typescript
// PATCH /rest/v1/diaries?id=eq.{diary_id}
interface UpdateDiaryRequest {
  title?: string;
  content?: string;
  entry_date?: string;
  tags?: string[];
  is_favorite?: boolean;
}

interface UpdateDiaryResponse {
  data: Diary[];
  error?: PostgrestError;
}
```

### **일기 삭제**
```typescript
// DELETE /rest/v1/diaries?id=eq.{diary_id}
interface DeleteDiaryResponse {
  error?: PostgrestError;
}
```

---

## 🤖 AI 분석 API

### **OpenAI 감정 분석**
```typescript
// POST https://api.openai.com/v1/chat/completions
interface AnalyzeEmotionRequest {
  model: 'gpt-3.5-turbo';
  messages: [
    {
      role: 'system';
      content: string; // 감정 분석 시스템 프롬프트
    },
    {
      role: 'user';
      content: string; // 일기 내용
    }
  ];
  temperature: 0.7;
  max_tokens: 500;
}

interface AnalyzeEmotionResponse {
  id: string;
  object: 'chat.completion';
  choices: [
    {
      message: {
        role: 'assistant';
        content: string; // JSON 형태의 분석 결과
      };
    }
  ];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
```

### **분석 결과 데이터 구조**
```typescript
interface AIAnalysisResult {
  mood_score: number; // 1-5점 감정 점수
  primary_emotion: string; // 주요 감정
  emotions: {
    joy: number;        // 기쁨 (0-1)
    sadness: number;    // 슬픔 (0-1)
    anger: number;      // 분노 (0-1)
    fear: number;       // 두려움 (0-1)
    surprise: number;   // 놀라움 (0-1)
    neutral: number;    // 중립 (0-1)
  };
  keywords: string[];   // 감정 키워드
  insights: string[];   // AI 인사이트
  advice: string;       // 조언 및 제안
  confidence: number;   // 분석 신뢰도 (0-1)
}
```

### **분석 결과 저장**
```typescript
// PATCH /rest/v1/diaries?id=eq.{diary_id}
interface SaveAnalysisRequest {
  mood_score: number;
  emotions: Record<string, number>;
  ai_analysis: AIAnalysisResult;
}
```

---

## 📊 통계 및 트렌드 API

### **감정 트렌드 조회**
```typescript
// GET /rest/v1/emotion_trends?user_id=eq.{user_id}&period_type=eq.{type}
interface GetTrendsParams {
  user_id: string;
  period_type: 'daily' | 'weekly' | 'monthly';
  start_date?: string;
  end_date?: string;
}

interface GetTrendsResponse {
  data: EmotionTrend[];
  error?: PostgrestError;
}
```

### **감정 통계**
```typescript
// GET /rest/v1/rpc/get_emotion_stats
interface EmotionStatsParams {
  user_id: string;
  period_days: number; // 최근 N일
}

interface EmotionStatsResponse {
  total_entries: number;
  avg_mood_score: number;
  most_common_emotion: string;
  emotion_distribution: Record<string, number>;
  mood_trend: 'improving' | 'declining' | 'stable';
}
```

---

## 🔧 유틸리티 API

### **파일 업로드 (프로필 이미지)**
```typescript
// POST /storage/v1/object/{bucket}/{path}
interface UploadFileRequest {
  bucket: 'avatars';
  file: File | Blob;
  path: string; // {user_id}/{filename}
}

interface UploadFileResponse {
  data: { path: string } | null;
  error?: StorageError;
}
```

### **이미지 URL 생성**
```typescript
// GET /storage/v1/object/public/{bucket}/{path}
interface GetPublicUrlParams {
  bucket: 'avatars';
  path: string;
}

interface GetPublicUrlResponse {
  data: { publicUrl: string };
}
```

---

## 🚨 에러 처리

### **표준 에러 응답**
```typescript
interface APIError {
  error: {
    message: string;
    details?: string;
    hint?: string;
    code?: string;
  };
  status: number;
}
```

### **주요 에러 코드**
- **401**: 인증 실패 (Unauthorized)
- **403**: 권한 없음 (Forbidden) 
- **404**: 리소스 없음 (Not Found)
- **409**: 중복 데이터 (Conflict)
- **422**: 유효성 검사 실패 (Unprocessable Entity)
- **429**: 요청 한도 초과 (Too Many Requests)
- **500**: 서버 내부 오류 (Internal Server Error)

### **에러 처리 전략**
```typescript
// 공통 에러 처리 함수
const handleAPIError = (error: any) => {
  if (error.status === 401) {
    // 토큰 만료 → 재로그인 필요
    return 'authentication_required';
  } else if (error.status === 403) {
    // 권한 없음 → 접근 제한
    return 'access_denied';
  } else if (error.status >= 500) {
    // 서버 오류 → 재시도 로직
    return 'server_error';
  } else {
    // 클라이언트 오류 → 사용자에게 메시지 표시
    return error.message || 'unknown_error';
  }
};
```

---

## 🔍 성능 최적화

### **캐싱 전략**
- **React Query**: 클라이언트 사이드 캐싱 (5분)
- **Supabase**: PostgreSQL 자동 캐싱
- **CDN**: 이미지 및 정적 자원 캐싱

### **페이지네이션**
```typescript
// 일기 목록 페이지네이션
interface PaginationParams {
  limit: number;     // 기본값: 20
  offset: number;    // 페이지 * limit
  order: string;     // 정렬 기준
}

// 무한 스크롤 지원
interface InfiniteQueryParams {
  cursor?: string;   // 마지막 항목 ID
  limit: number;     // 한 번에 로드할 개수
}
```

### **실시간 업데이트**
```typescript
// Supabase Realtime 구독
const subscription = supabase
  .channel('diary_changes')
  .on('postgres_changes', 
    { 
      event: '*', 
      schema: 'public', 
      table: 'diaries',
      filter: `user_id=eq.${user.id}`
    }, 
    (payload) => {
      // 실시간 데이터 업데이트
      queryClient.invalidateQueries(['diaries']);
    }
  )
  .subscribe();
```

---

## 🚨 **현재 알려진 이슈**

### **profiles 테이블 INSERT 문제**
**증상**: Android에서 사용자 프로필 저장 실패
**원인**: RLS 정책 또는 INSERT 권한 문제
**해결책**: 
```typescript
// upsert 패턴 사용
const { data, error } = await supabase
  .from('profiles')
  .upsert([profileData])
  .select()
  .single();
```

### **이메일 인증 SMTP 실패**
**증상**: 모든 플랫폼에서 인증 메일 발송 실패
**임시 해결**: 개발 중 이메일 인증 비활성화
**설정 위치**: Authentication → Providers → Email

### **플랫폼별 네트워크 문제**
**iOS**: Supabase 연결 간헐적 실패
**Android**: 일반적으로 안정적
**디버깅**: DebugScreen.tsx 활용

---

**📌 이 API 명세서는 개발 진행에 따라 업데이트됩니다.**
**모든 API 호출 시 이 명세서의 인터페이스를 준수해야 합니다.**
