# 📋 MindMirror 프로젝트 문서 통합

## 🎯 이 문서의 목적
모든 개발 논의와 작업에서 **반드시 참조해야 할 핵심 문서들**을 한 곳에 모아 일관성 있는 개발을 보장합니다.

---

## 📁 **1. 프로젝트 구조 (ARCHITECTURE.md)**
```
mindmirror-app/
├── src/
│   ├── components/               # 재사용 컴포넌트
│   │   ├── common/              # 공통 컴포넌트 (Button, Input, Modal 등)
│   │   ├── diary/               # 일기 관련 컴포넌트
│   │   └── analysis/            # AI 분석 컴포넌트
│   ├── screens/                 # 화면 컴포넌트
│   │   ├── auth/               # 인증 관련 화면
│   │   ├── diary/              # 일기 관련 화면
│   │   ├── dashboard/          # 대시보드/분석 화면
│   │   └── settings/           # 설정 화면
│   ├── navigation/             # 네비게이션 설정
│   ├── services/               # API 호출 및 비즈니스 로직
│   ├── types/                  # TypeScript 타입 정의
│   ├── utils/                  # 유틸리티 함수
│   ├── hooks/                  # 커스텀 훅
│   └── contexts/               # React Context
```

**📌 구조 원칙:**
- 기능별 폴더 분리 (auth, diary, analysis, settings)
- 재사용성을 고려한 컴포넌트 구조
- 서비스 레이어와 UI 레이어 분리
- 웹 MVP와 동일한 비즈니스 로직 활용

---

## 🎯 **2. 제품 요구사항 (PRD.md)**

### **핵심 기능**
1. **사용자 인증**
   - 이메일/비밀번호 + Google OAuth
   - Supabase Auth 기반
   - 플랫폼별 최적화 (Android/iOS)

2. **일기 작성 및 관리**
   - 일기 작성, 수정, 삭제
   - 임시 저장 기능 (오프라인 지원)
   - 날짜별 조회 및 검색

3. **AI 감정 분석**
   - OpenAI GPT-3.5-turbo 기반
   - 실시간 감정 분석
   - 감정 트렌드 시각화

4. **대시보드 및 통계**
   - 감정 변화 차트
   - 주간/월간 리포트
   - 개인화된 인사이트

### **우선순위**
1. **Phase 1**: 기본 인증 + 일기 작성 (현재 단계)
2. **Phase 2**: AI 분석 + 기본 차트
3. **Phase 3**: 고급 분석 + 알림 시스템

---

## 🔌 **3. API 명세서 (API_SPEC.md)**

### **Supabase Tables**
```sql
-- users (auth.users 사용)
-- profiles
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  username TEXT,
  full_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- diaries
CREATE TABLE diaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  entry_date DATE NOT NULL,
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 5),
  emotions JSONB,
  ai_analysis JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **Service Functions**
```typescript
// 인증 서비스 (src/services/auth.ts)
- signUp(email, password, metadata)
- signIn(email, password)
- signInWithGoogle()
- signOut()
- getUserProfile(userId)

// 일기 서비스 (src/services/diary.ts)
- createDiary(diary)
- getDiaries(userId, filters?)
- updateDiary(diaryId, updates)
- deleteDiary(diaryId)

// AI 분석 서비스 (src/services/aiService.ts)
- analyzeJournal(content)
- getEmotionTrends(userId, period)
```

### **OpenAI API 통합**
```typescript
// AI 감정 분석 요청
POST https://api.openai.com/v1/chat/completions
{
  "model": "gpt-3.5-turbo",
  "messages": [
    {
      "role": "system",
      "content": "감정 분석 전문가로서 일기 내용을 분석하세요..."
    },
    {
      "role": "user", 
      "content": "일기 내용..."
    }
  ]
}
```

---

## ⚙️ **4. 개발 가이드라인**

### **코딩 규칙**
- TypeScript 필수 사용
- ESLint + Prettier 코드 스타일 준수
- 컴포넌트명: PascalCase
- 파일명: kebab-case (hooks, utils)
- 상수: UPPER_SNAKE_CASE

### **브랜치 전략**
- `main`: 프로덕션 브랜치
- `develop`: 개발 브랜치
- `feature/기능명`: 기능 개발 브랜치
- `fix/버그명`: 버그 수정 브랜치

### **커밋 컨벤션**
```
feat: 새로운 기능 추가
fix: 버그 수정
docs: 문서 수정
style: 코드 스타일 변경
refactor: 리팩토링
test: 테스트 추가/수정
chore: 빌드 업무, 패키지 설정 등
```

---

## 🚨 **5. 현재 우선 해결 과제**

### **Phase 1 목표 (6월 말)**
1. ✅ 네비게이션 구조 완성
2. 🔄 **인증 시스템 안정화** (진행 중)
   - Android 프로필 저장 문제
   - iOS 데이터 전송 문제  
   - 이메일 인증 발송 문제
3. 🔄 일기 작성/저장 기능 완성
4. 🔄 기본 AI 분석 연동

### **기술 스택 준수사항**
- **React Native**: Expo SDK 50+
- **상태 관리**: React Query + Context API
- **네비게이션**: React Navigation v7
- **스타일링**: StyleSheet (네이티브)
- **백엔드**: Supabase (기존 웹과 동일)
- **AI**: OpenAI GPT-3.5-turbo

---

## 📞 **6. 개발자와의 소통 규칙**

### **모든 개발 논의 시 필수 체크사항**
1. ✅ 현재 프로젝트 구조에 맞는가?
2. ✅ PRD의 우선순위와 일치하는가?
3. ✅ API 명세서를 준수하는가?
4. ✅ 웹 MVP와의 일관성을 유지하는가?
5. ✅ 현재 Phase 목표에 기여하는가?

### **새로운 기능 추가 시**
1. PRD 우선순위 확인
2. 기존 API/서비스 재사용 검토
3. 컴포넌트 재사용성 고려
4. TypeScript 타입 정의
5. 테스트 계획 수립

### **버그 수정 시**
1. 근본 원인 분석 (네트워크/플랫폼/코드)
2. 다른 플랫폼 영향도 확인
3. 웹 MVP 동작과 비교 검토
4. 테스트 시나리오 업데이트

---

**📌 이 문서는 모든 개발 작업의 북극성입니다. 새로운 작업 시 반드시 참조하세요!**
