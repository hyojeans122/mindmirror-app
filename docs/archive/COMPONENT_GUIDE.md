# 📱 MindMirror 컴포넌트 가이드

## 📁 프로젝트 파일 구조

```
mindmirror-app/
├── src/
│   ├── components/               # 재사용 가능한 컴포넌트
│   │   ├── common/              # 공통 컴포넌트
│   │   │   ├── Button/
│   │   │   ├── Input/
│   │   │   ├── LoadingOverlay/  # 웹에서 이식
│   │   │   └── Modal/
│   │   ├── diary/               # 일기 관련 (웹에서 이식)
│   │   │   ├── SimpleJournalEntry/  # ✅ 웹 컴포넌트 직접 이식
│   │   │   ├── DiaryCard/
│   │   │   └── DiaryList/
│   │   └── analysis/            # AI 분석 (웹에서 이식)
│   │       ├── AIAnalysis/      # ✅ 웹 컴포넌트 직접 이식
│   │       └── EmotionChart/    # Recharts → Victory Native
│   │
│   ├── screens/             # 화면 컴포넌트
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   └── SplashScreen.tsx
│   │   ├── diary/
│   │   │   ├── DiaryScreen.tsx      # 웹의 Index.tsx 이식
│   │   │   ├── DiaryListScreen.tsx  # 웹의 Calendar.tsx 이식
│   │   │   └── DiaryDetailScreen.tsx
│   │   ├── dashboard/
│   │   │   └── DashboardScreen.tsx  # 웹의 EmotionDashboard.tsx 이식
│   │   └── settings/
│   │       ├── SettingsScreen.tsx
│   │       └── SettingsScreen.tsx   # 웹의 Settings.tsx 이식
│   │
│   ├── navigation/          # 네비게이션 설정
│   │   ├── AppNavigator.tsx
│   │   ├── AuthNavigator.tsx
│   │   └── TabNavigator.tsx
│   │
│   ├── services/                # ✅ 웹에서 완전 이식 가능
│   │   ├── supabase.ts         # ✅ 동일
│   │   ├── aiService.ts        # ✅ 동일 (OpenAI API)
│   │   ├── diary.ts            # ✅ 동일 (CRUD 로직)
│   │   ├── auth.ts             # ✅ 유사 (Google OAuth만 수정)
│   │   └── storage.ts          # localStorage → AsyncStorage
│   │
│   ├── utils/                   # ✅ 대부분 웹에서 이식 가능
│   │   ├── storage.ts          # localStorage → AsyncStorage 래퍼
│   │   ├── dateUtils.ts        # ✅ date-fns 동일
│   │   └── validation.ts       # ✅ zod 동일
│   │
│   ├── hooks/                   # ✅ 웹에서 완전 이식 가능
│   │   ├── useAuth.ts          # ✅ Context API 동일
│   │   ├── useDiary.ts         # ✅ TanStack Query 동일
│   │   └── useAnalytics.ts     # ✅ 분석 로직 동일
│   │
│   ├── types/                   # ✅ 웹에서 완전 이식 가능
│   │   ├── api.ts              # ✅ Supabase 타입 동일
│   │   ├── diary.ts            # ✅ 일기 타입 동일
│   │   └── navigation.ts       # React Navigation 전용
│   │
│   └── contexts/                # ✅ 웹에서 완전 이식 가능
│       └── AuthContext.tsx     # ✅ Context API 동일
│
├── assets/                      # 정적 리소스
│   ├── images/
│   ├── icons/                   # 웹 파비콘 → 앱 아이콘 변환
│   └── fonts/
│
├── android/                     # Android 네이티브
├── ios/                         # iOS 네이티브 (맥미니 후)
└── __tests__/                   # 테스트 (웹 테스트 이식)
```

---

## 🖼️ 화면별 컴포넌트 상세 설명

### 🔐 **인증 화면 (Authentication Screens)**

#### 📍 `src/screens/auth/LoginScreen.js`
- **기능**: 사용자 로그인 및 회원가입 처리
- **주요 컴포넌트**:
  - 이메일/비밀번호 입력 폼
  - 로그인/회원가입 버튼
  - 소셜 로그인 옵션 (추후 추가 예정)
- **상태 관리**: AuthContext를 통한 인증 상태 관리
- **API 호출**: `auth.ts` 서비스 사용

#### 📍 `src/screens/auth/SignupScreen.js`
- **기능**: 신규 회원가입 처리
- **주요 컴포넌트**:
  - 사용자 정보 입력 폼 (이름, 이메일, 비밀번호)
  - 이용약관 동의 체크박스
  - 회원가입 완료 버튼
- **Supabase 연동**: profiles 테이블에 사용자 정보 저장

---

### 📝 **일기 화면 (Diary Screens)**

#### 📍 `src/screens/diary/DiaryWriteScreen.js` ⭐
**현재 주요 화면 - 일기 작성**
- **파일 크기**: 9.0KB (355줄)
- **기능**:
  - 일기 제목 입력 (`제목을 입력하세요`)
  - 일기 내용 작성 (`오늘 하루는 어땠나요? 자유롭게 마음을 표현해보세요...`)
  - 글자 수 제한 표시 (`0/100`, `0/5000`)
  - 일기 작성 팁 제공
  - 저장 기능 (`일기 저장하기` 버튼)
- **UI 요소**:
  - 상단 네비게이션 (뒤로가기, 저장 버튼)
  - 날짜 표시 (`2025년 6월 17일`)
  - 작성 가이드 박스 (💡 일기 작성 팁)
- **API 연동**: `diary.ts` 서비스로 일기 저장

#### 📍 `src/screens/diary/HomeScreen.js`
- **기능**: 일기 목록 및 홈 대시보드
- **주요 컴포넌트**:
  - 최근 일기 목록
  - 감정 상태 요약
  - 새 일기 작성 버튼
- **네비게이션**: DiaryWriteScreen으로 이동

---

### ⚙️ **설정 화면 (Settings Screens)**

#### 📍 `src/screens/settings/SettingsScreen.js` ⭐
**현재 주요 화면 - 설정**
- **파일 크기**: 7.2KB (275줄)
- **기능**:
  - **계정 관리**: 개인 설정, 테마 설정, 백업 및 동기화
  - **계정 관리**: 계정 관리, 프로필 수정, 비밀번호 변경
  - **정보**: 앱 정보, 이용약관, 개인정보처리방침
  - **로그아웃**: 빨간색 로그아웃 버튼
- **UI 요소**:
  - 설정 항목별 구분
  - 오른쪽 화살표 네비게이션 아이콘
  - 앱 버전 표시 (`v1.0.0`)
  - 하단 브랜딩 (`MindMirror • 마음을 기록하는 공간의 감정 여행을 함께합니다`)
- **네비게이션**: 각 설정 항목별 세부 화면 이동

---

### 📊 **분석 화면 (Analysis Screens)**

#### 📍 `src/screens/AnalysisScreen.tsx`
- **기능**: 감정 분석 및 인사이트 제공
- **주요 컴포넌트**:
  - 감정 트렌드 차트
  - 주간/월간 요약
  - AI 기반 감정 분석 결과

---

### 🏠 **홈 화면 (Home Screen)**

#### 📍 `src/screens/HomeScreen.tsx`
- **기능**: 앱의 메인 대시보드
- **주요 컴포넌트**:
  - 오늘의 감정 상태
  - 최근 일기 미리보기
  - 빠른 작성 버튼

---

## 🔧 **공통 컴포넌트 (Common Components)**

### 📱 **네비게이션**
#### 📍 `src/navigation/AppNavigator.tsx`
- **기능**: 앱 전체 네비게이션 구조 관리
- **구조**:
  - Stack Navigator (화면 스택 관리)
  - Tab Navigator (하단 탭)
  - 인증 상태에 따른 화면 분기

---

## 🔌 **서비스 및 API**

### 📍 `src/services/auth.ts`
- **기능**: 사용자 인증 관련 API 호출
- **주요 함수**:
  - `signUp()`: 회원가입
  - `signIn()`: 로그인
  - `signOut()`: 로그아웃
- **Supabase 연동**: 인증 및 profiles 테이블 관리

### 📍 `src/services/diary.ts`
- **기능**: 일기 CRUD 작업
- **주요 함수**:
  - `createDiary()`: 일기 생성
  - `getDiaries()`: 일기 목록 조회
  - `updateDiary()`: 일기 수정
  - `deleteDiary()`: 일기 삭제

### 📍 `src/services/aiService.ts`
- **기능**: AI 감정 분석 서비스
- **OpenAI API 연동**: 일기 내용 기반 감정 분석

---

## 🐛 **현재 알려진 이슈**

### ⚠️ **발견된 문제들** (DEBUG_GUIDE.md 참조)
1. **Android**: 사용자 이름이 DB에 저장되지 않음
2. **인증 메일**: 발송 실패 (모든 플랫폼)
3. **iOS**: 회원가입 데이터가 전혀 전송되지 않음

### 🔍 **디버깅 도구**
- 개발용 디버그 화면 (`DebugScreen.tsx`)
- 실시간 Supabase 연결 상태 확인
- 콘솔 로그를 통한 상세 디버깅

---

## 📋 **다음 개발 계획**

### 🎯 **우선순위 높음**
1. 인증 시스템 안정화
2. 일기 저장/불러오기 최적화
3. AI 감정 분석 정확도 개선

### 🔮 **향후 추가 예정**
1. 푸시 알림 시스템
2. 소셜 로그인 (Google, Apple)
3. 데이터 백업/복원 기능
4. 오프라인 모드 지원

---

*이 문서는 프로젝트 진행에 따라 지속적으로 업데이트됩니다.* 