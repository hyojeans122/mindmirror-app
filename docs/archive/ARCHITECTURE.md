# 🏗️ MindMirror 프로젝트 아키텍처

## 📁 파일 구조 상세

### **src/components/** - 재사용 컴포넌트
```
components/
├── common/                      # 공통 UI 컴포넌트
│   ├── Button/                 # 커스텀 버튼 컴포넌트
│   │   ├── index.tsx
│   │   └── styles.ts
│   ├── Input/                  # 입력 필드 컴포넌트
│   ├── LoadingOverlay/         # 로딩 오버레이 (웹에서 이식)
│   ├── Modal/                  # 모달 컴포넌트
│   └── Card/                   # 카드 레이아웃
├── diary/                      # 일기 관련 컴포넌트 (웹에서 이식)
│   ├── SimpleJournalEntry/     # ✅ 웹에서 직접 이식
│   ├── DiaryCard/              # 일기 카드 컴포넌트
│   └── DiaryList/              # 일기 목록 컴포넌트
└── analysis/                   # AI 분석 컴포넌트 (웹에서 이식)
    ├── AIAnalysis/             # ✅ 웹에서 직접 이식
    └── EmotionChart/           # Recharts → Victory Native 변환
```

### **src/screens/** - 화면 컴포넌트
```
screens/
├── auth/                       # 인증 화면
│   ├── LoginScreen.tsx         # 로그인 화면
│   ├── SignupScreen.tsx        # 회원가입 화면
│   ├── LoadingScreen.tsx       # 초기 로딩 화면
│   └── DebugScreen.tsx         # 개발용 디버그 화면
├── diary/                      # 일기 관련 화면
│   ├── HomeScreen.js           # 홈/대시보드 (웹 Index.tsx 이식)
│   ├── DiaryWriteScreen.js     # 일기 작성 화면
│   ├── DiaryDetailScreen.js    # 일기 상세 보기
│   └── DiaryListScreen.js      # 일기 목록 (웹 Calendar.tsx 이식)
├── dashboard/                  # 분석/대시보드 화면
│   └── AnalyticsScreen.js      # 감정 분석 (웹 EmotionDashboard.tsx 이식)
└── settings/                   # 설정 화면
    └── SettingsScreen.js       # 설정 메뉴 (웹 Settings.tsx 이식)
```

### **src/services/** - 비즈니스 로직 (✅ 웹에서 100% 이식 가능)
```
services/
├── supabase.ts                 # ✅ 웹과 동일
├── auth.ts                     # ✅ Google OAuth만 플랫폼별 수정
├── diary.ts                    # ✅ CRUD 로직 동일
├── aiService.ts                # ✅ OpenAI API 동일
└── storage.ts                  # localStorage → AsyncStorage 변환
```

### **src/navigation/** - 네비게이션 구조
```
navigation/
├── AppNavigator.tsx            # 루트 네비게이터 (인증 상태 기반)
├── AuthNavigator.tsx           # 인증 화면 스택
└── TabNavigator.tsx            # 메인 앱 탭 네비게이션
```

## 🎯 설계 원칙

### **1. 컴포넌트 설계**
- **Atomic Design**: 작은 컴포넌트 조합으로 복잡한 UI 구성
- **Single Responsibility**: 각 컴포넌트는 하나의 책임만
- **Props Interface**: TypeScript로 명확한 Props 정의
- **Reusability**: 웹과 모바일에서 재사용 가능한 로직 분리

### **2. 상태 관리**
- **React Query**: 서버 상태 관리 (캐싱, 동기화)
- **Context API**: 전역 상태 (인증, 테마 등)
- **Local State**: 컴포넌트별 UI 상태
- **AsyncStorage**: 영구 저장 (웹의 localStorage 대체)

### **3. 데이터 플로우**
```
UI Component → Custom Hook → Service Layer → Supabase/API
     ↑                                            ↓
React Query Cache ← ← ← ← ← ← ← ← ← ← ← ← ← ← Response
```

### **4. 폴더 네이밍 규칙**
- **컴포넌트 폴더**: PascalCase (Button/, DiaryCard/)
- **유틸리티 폴더**: camelCase (dateUtils/, apiClient/)
- **화면 폴더**: camelCase (auth/, diary/, settings/)
- **서비스 파일**: camelCase (auth.ts, diary.ts)

## 🔄 웹 MVP 이식 가이드

### **100% 이식 가능한 부분**
- ✅ `src/services/` - 모든 API 로직
- ✅ `src/types/` - TypeScript 타입 정의
- ✅ `src/hooks/` - 커스텀 훅 (UI 무관한 로직)
- ✅ `src/utils/` - 유틸리티 함수
- ✅ `src/contexts/` - React Context

### **플랫폼별 수정 필요한 부분**
- 🔄 UI 컴포넌트 (HTML → React Native 컴포넌트)
- 🔄 네비게이션 (React Router → React Navigation)
- 🔄 스타일링 (CSS → StyleSheet)
- 🔄 저장소 (localStorage → AsyncStorage)
- 🔄 OAuth (웹 브라우저 → 네이티브 인증)

### **새롭게 추가되는 부분**
- 📱 네이티브 기능 (알림, 카메라 등)
- 📱 플랫폼별 권한 관리
- 📱 앱 라이프사이클 관리
- 📱 오프라인 동기화 강화

## 🚀 성능 최적화 전략

### **1. 번들 최적화**
- Tree Shaking으로 불필요한 코드 제거
- Code Splitting으로 초기 로딩 시간 단축
- 이미지 최적화 (WebP, 적절한 해상도)

### **2. 렌더링 최적화**
- React.memo()로 불필요한 리렌더링 방지
- useMemo(), useCallback() 활용
- FlatList로 대용량 리스트 가상화

### **3. 네트워크 최적화**
- React Query 캐싱 전략
- 오프라인 우선 데이터 동기화
- 이미지 lazy loading

## 🧪 테스트 전략

### **테스트 계층**
1. **Unit Tests**: 개별 함수/컴포넌트
2. **Integration Tests**: 서비스 레이어 통합
3. **E2E Tests**: 전체 사용자 플로우
4. **Platform Tests**: iOS/Android 플랫폼별

### **테스트 도구**
- **Jest**: 단위 테스트
- **React Native Testing Library**: 컴포넌트 테스트
- **Detox**: E2E 테스트
- **Flipper**: 디버깅 및 성능 모니터링
