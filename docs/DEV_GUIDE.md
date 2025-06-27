# 🛠️ MindMirror 개발 가이드

> **출시 목표**: 프로덕션 Ready 코드로 즉시 앱 출시
> **원칙**: 웹 MVP 호환성 + TypeScript + 에러 처리 완벽

---

## 🏗️ **프로젝트 아키텍처**

### **디렉토리 구조**
```
src/
├── components/           # 재사용 가능한 UI 컴포넌트
│   ├── common/          # 공통 컴포넌트 (Button, Input, Loading)
│   ├── diary/           # 일기 전용 컴포넌트 (DiaryCard, EmotionTag)
│   ├── analysis/        # AI 분석 컴포넌트 (AnalysisChart, EmotionTrend)
│   └── dashboard/       # 대시보드 컴포넌트 (StatCard, WeeklyChart)
├── screens/             # 화면 컴포넌트 (네비게이션 대상)
│   ├── auth/           # LoginScreen, SignupScreen, LoadingScreen
│   ├── diary/          # HomeScreen, DiaryWriteScreen, DiaryDetailScreen
│   ├── dashboard/      # DashboardScreen, AnalyticsScreen
│   ├── analysis/       # AIAnalysisResultScreen
│   └── settings/       # SettingsScreen
├── services/            # API 호출 로직 (웹과 100% 동일)
│   ├── supabase.ts     # Supabase 클라이언트 설정
│   ├── auth.ts         # 인증 관련 API
│   ├── diary.ts        # 일기 CRUD API
│   ├── aiService.ts    # OpenAI API 호출
│   └── emotionAnalytics.ts # 감정 데이터 분석
├── navigation/          # React Navigation 설정
│   ├── AppNavigator.tsx     # 메인 네비게이터
│   ├── AuthNavigator.tsx    # 인증 스택
│   └── TabNavigator.tsx     # 하단 탭
├── types/              # TypeScript 타입 정의
│   ├── index.ts        # 공통 타입
│   └── navigation.ts   # 네비게이션 타입
├── hooks/              # 커스텀 React 훅
│   └── useDiary.ts     # 일기 관련 로직
├── contexts/           # React Context
│   └── AuthContext.tsx # 인증 상태 관리
└── utils/              # 유틸리티 함수
    ├── storage.ts      # AsyncStorage 래퍼
    ├── dateUtils.ts    # 날짜 유틸리티
    └── alert.ts        # 알림 유틸리티
```

### **데이터 플로우**
```
Screen Component
    ↓ (event)
Custom Hook (useDiary, useAuth)
    ↓ (API call)
Service Layer (diary.ts, auth.ts)
    ↓ (HTTP request)
Supabase / OpenAI
    ↓ (response)
React Query Cache
    ↓ (data)
UI Update
```

---

## 📱 **핵심 화면 구조**

### **인증 플로우**
```
AuthScreen (진입점)
├── LoginScreen          # 이메일/비밀번호 로그인
├── SignupScreen         # 회원가입 + 프로필 생성
└── LoadingScreen        # 자동 로그인 확인
```

### **메인 앱 플로우**
```
TabNavigator (하단 탭)
├── 홈 (HomeScreen)          # 일기 목록 + 작성 버튼
├── 작성 (DiaryWriteScreen)   # 일기 작성/수정
├── 분석 (DashboardScreen)    # 감정 트렌드 차트
└── 설정 (SettingsScreen)     # 사용자 설정
```

### **상세 화면**
```
DiaryDetailScreen        # 개별 일기 조회/수정/삭제
AIAnalysisResultScreen   # AI 분석 결과 상세보기
```

---

## 🔧 **개발 패턴 및 컨벤션**

### **1. 컴포넌트 작성 패턴**

#### **✅ DO: 함수형 컴포넌트 + TypeScript**
```tsx
// 📁 src/components/diary/DiaryCard.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DiaryEntry } from '../../types';

interface DiaryCardProps {
  diary: DiaryEntry;
  onPress: (id: string) => void;
}

export const DiaryCard: React.FC<DiaryCardProps> = ({ diary, onPress }) => {
  // 일기 카드 컴포넌트 - 홈 화면에서 개별 일기를 표시
  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={() => onPress(diary.id)}
    >
      <Text style={styles.date}>{diary.created_at}</Text>
      <Text style={styles.mood}>{diary.mood_emoji}</Text>
      <Text style={styles.content} numberOfLines={2}>
        {diary.content}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    padding: 16,
    marginVertical: 8,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  date: { fontSize: 14, color: '#666' },
  mood: { fontSize: 24, marginVertical: 8 },
  content: { fontSize: 16, lineHeight: 24 },
});
```

#### **❌ DON'T: 클래스 컴포넌트나 인라인 스타일**
```tsx
// ❌ 클래스 컴포넌트 사용 금지
class DiaryCard extends Component { ... }

// ❌ 인라인 스타일 사용 금지
<View style={{ padding: 16, backgroundColor: '#fff' }}>
```

### **2. 서비스 레이어 패턴** (웹과 100% 동일)

#### **✅ DO: async/await + 에러 처리**
```typescript
// 📁 src/services/diary.ts
import { supabase } from './supabase';
import { DiaryEntry, CreateDiaryRequest } from '../types';

export const diaryService = {
  // 새 일기 생성 - 에러 처리와 타입 안전성 보장
  async createEntry(entry: CreateDiaryRequest): Promise<DiaryEntry> {
    try {
      const { data, error } = await supabase
        .from('diary_entries')
        .insert([{
          user_id: entry.user_id,
          content: entry.content,
          mood_score: entry.mood_score,
          mood_emoji: entry.mood_emoji,
          created_at: new Date().toISOString(),
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('일기 생성 실패:', error);
      throw new Error('일기를 저장할 수 없습니다. 다시 시도해주세요.');
    }
  },

  // 사용자 일기 목록 조회 - 날짜 순 정렬
  async getUserEntries(userId: string): Promise<DiaryEntry[]> {
    try {
      const { data, error } = await supabase
        .from('diary_entries')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('일기 목록 조회 실패:', error);
      throw new Error('일기 목록을 불러올 수 없습니다.');
    }
  },
};
```

### **3. 커스텀 훅 패턴**

#### **✅ DO: React Query + 에러 상태 관리**
```typescript
// 📁 src/hooks/useDiary.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { diaryService } from '../services/diary';
import { useAuth } from '../contexts/AuthContext';

export const useDiary = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // 일기 목록 조회 훅 - 자동 캐싱과 에러 처리
  const { data: entries, isLoading, error } = useQuery({
    queryKey: ['diary-entries', user?.id],
    queryFn: () => diaryService.getUserEntries(user!.id),
    enabled: !!user?.id,
  });

  // 새 일기 생성 뮤테이션 - 성공 시 캐시 무효화
  const createEntry = useMutation({
    mutationFn: diaryService.createEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary-entries'] });
    },
    onError: (error) => {
      console.error('일기 생성 실패:', error);
    },
  });

  return {
    entries: entries || [],
    isLoading,
    error,
    createEntry: createEntry.mutate,
    isCreating: createEntry.isPending,
  };
};
```

### **4. 네비게이션 타입 안전성**

#### **✅ DO: 타입 정의 + 네비게이션 프롭스**
```typescript
// 📁 src/types/navigation.ts
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  DiaryDetail: { diaryId: string };
  DiaryWrite: { diaryId?: string };
  AIAnalysisResult: { analysisId: string };
};

export type TabParamList = {
  Home: undefined;
  Write: undefined;
  Dashboard: undefined;
  Settings: undefined;
};
```

```tsx
// 📁 src/screens/diary/DiaryDetailScreen.tsx
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';

type DiaryDetailScreenRouteProp = RouteProp<RootStackParamList, 'DiaryDetail'>;
type DiaryDetailScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'DiaryDetail'>;

interface Props {
  route: DiaryDetailScreenRouteProp;
  navigation: DiaryDetailScreenNavigationProp;
}

export const DiaryDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { diaryId } = route.params; // 타입 안전한 파라미터 접근
  // 일기 상세 화면 로직
};
```

### **5. 스타일링 패턴**

#### **✅ DO: StyleSheet.create + 일관된 디자인 시스템**
```typescript
// 📁 src/styles/theme.ts
export const theme = {
  colors: {
    primary: '#007AFF',
    secondary: '#5856D6',
    success: '#34C759',
    warning: '#FF9500',
    error: '#FF3B30',
    background: '#F2F2F7',
    surface: '#FFFFFF',
    text: '#000000',
    textSecondary: '#8E8E93',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  typography: {
    h1: { fontSize: 28, fontWeight: 'bold' },
    h2: { fontSize: 22, fontWeight: 'bold' },
    body: { fontSize: 16, lineHeight: 24 },
    caption: { fontSize: 14, color: '#8E8E93' },
  },
};
```

```tsx
// 컴포넌트에서 테마 사용
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
});
```

---

## 🔒 **인증 시스템 구현**

### **Supabase 인증 연동**
```typescript
// 📁 src/services/auth.ts
import { supabase } from './supabase';
import { SignUpRequest, User } from '../types';

export const authService = {
  // 회원가입 - 프로필 생성까지 원자적 처리
  async signUp(userData: SignUpRequest): Promise<User> {
    try {
      // 1. Supabase Auth에 사용자 생성
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('사용자 생성 실패');

      // 2. profiles 테이블에 사용자 정보 저장 (upsert로 안전성 보장)
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .upsert([{
          id: authData.user.id,
          username: userData.username,
          email: userData.email,
          created_at: new Date().toISOString(),
        }])
        .select()
        .single();

      if (profileError) {
        console.error('프로필 생성 실패:', profileError);
        throw new Error('사용자 프로필을 생성할 수 없습니다.');
      }

      return profileData;
    } catch (error) {
      console.error('회원가입 실패:', error);
      throw error;
    }
  },

  // 로그인 - 세션 확인 및 프로필 조회
  async signIn(email: string, password: string): Promise<User> {
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('로그인 실패');

      // 프로필 정보 조회
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;
      return profileData;
    } catch (error) {
      console.error('로그인 실패:', error);
      throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.');
    }
  },
};
```

---

## 🤖 **AI 서비스 통합**

### **OpenAI API 연동**
```typescript
// 📁 src/services/aiService.ts
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
});

export const aiService = {
  // 감정 분석 API - 구조화된 응답 보장
  async analyzeMood(content: string): Promise<MoodAnalysis> {
    try {
      const prompt = `다음 일기 내용을 분석해서 JSON 형태로 응답해주세요:
      
텍스트: "${content}"

응답 형식:
{
  "mood_score": 1-10 숫자,
  "mood_emoji": "😊",
  "mood_label": "기쁨",
  "emotions": ["행복", "만족", "성취감"],
  "summary": "오늘은 전반적으로 긍정적인 하루였습니다."
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 500,
      });

      const result = response.choices[0]?.message?.content;
      if (!result) throw new Error('AI 응답 없음');

      return JSON.parse(result);
    } catch (error) {
      console.error('감정 분석 실패:', error);
      // 폴백 응답 제공
      return {
        mood_score: 5,
        mood_emoji: "😐",
        mood_label: "평범함",
        emotions: ["보통"],
        summary: "감정 분석을 완료할 수 없었습니다.",
      };
    }
  },
};
```

---

## 📊 **데이터 분석 및 차트**

### **Victory Native 차트 구현**
```tsx
// 📁 src/components/analysis/EmotionTrendChart.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { VictoryChart, VictoryLine, VictoryTheme, VictoryScatter } from 'victory-native';
import { EmotionData } from '../../types';

interface EmotionTrendChartProps {
  data: EmotionData[];
}

export const EmotionTrendChart: React.FC<EmotionTrendChartProps> = ({ data }) => {
  // 감정 트렌드 차트 컴포넌트 - 지난 7일간의 감정 변화 시각화
  const chartData = data.map((item, index) => ({
    x: index + 1,
    y: item.mood_score,
    date: item.date,
  }));

  return (
    <View style={styles.container}>
      <VictoryChart
        theme={VictoryTheme.material}
        height={200}
        padding={{ left: 40, top: 20, right: 40, bottom: 40 }}
      >
        <VictoryLine
          data={chartData}
          style={{
            data: { stroke: "#007AFF", strokeWidth: 2 },
          }}
        />
        <VictoryScatter
          data={chartData}
          size={5}
          style={{
            data: { fill: "#007AFF" },
          }}
        />
      </VictoryChart>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginVertical: 8,
  },
});
```

---

## 🧪 **테스트 패턴**

### **단위 테스트 (Jest + Testing Library)**
```typescript
// 📁 __tests__/services/diary.test.ts
import { diaryService } from '../../src/services/diary';
import { supabase } from '../../src/services/supabase';

jest.mock('../../src/services/supabase');
const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('diaryService', () => {
  describe('createEntry', () => {
    it('일기 생성 성공 시 데이터 반환', async () => {
      // Mock 설정
      const mockEntry = {
        id: '1',
        content: '테스트 일기',
        mood_score: 8,
        user_id: 'user1',
      };

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockEntry,
              error: null,
            }),
          }),
        }),
      } as any);

      // 테스트 실행
      const result = await diaryService.createEntry({
        content: '테스트 일기',
        mood_score: 8,
        user_id: 'user1',
      });

      // 검증
      expect(result).toEqual(mockEntry);
    });
  });
});
```

---

## 🔍 **디버깅 및 로깅**

### **개발용 디버그 화면**
```tsx
// 📁 src/screens/auth/DebugScreen.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { supabase } from '../../services/supabase';

export const DebugScreen: React.FC = () => {
  const [connectionStatus, setConnectionStatus] = useState<string>('확인 중...');

  // Supabase 연결 상태 테스트 함수
  const testConnection = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('count')
        .limit(1);

      if (error) {
        setConnectionStatus(`연결 실패: ${error.message}`);
      } else {
        setConnectionStatus('연결 성공');
      }
    } catch (err) {
      setConnectionStatus(`오류: ${err}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔍 디버그 화면</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Supabase 연결 상태</Text>
        <Text style={styles.status}>{connectionStatus}</Text>
        <TouchableOpacity style={styles.button} onPress={testConnection}>
          <Text style={styles.buttonText}>연결 테스트</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: '#f5f5f5' 
  },
  title: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    marginBottom: 20 
  },
  section: { 
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 8, 
    marginBottom: 16 
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: '600', 
    marginBottom: 8 
  },
  status: { 
    fontSize: 16, 
    marginBottom: 12, 
    color: '#666' 
  },
  button: { 
    backgroundColor: '#007AFF', 
    padding: 12, 
    borderRadius: 6 
  },
  buttonText: { 
    color: '#fff', 
    textAlign: 'center', 
    fontWeight: '600' 
  },
});
```

---

## 🚀 **배포 준비**

### **환경변수 관리**
```typescript
// 📁 app.config.js
export default {
  expo: {
    name: "MindMirror",
    slug: "mindmirror-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      openaiApiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.anonymous.mindmirrorapp"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.anonymous.mindmirrorapp"
    }
  }
};
```

---

## ✅ **개발 체크리스트**

### **새 기능 추가 시**
- [ ] TypeScript 타입 정의 완료
- [ ] 에러 처리 및 로딩 상태 구현
- [ ] 웹 MVP와 호환성 확인
- [ ] 단위 테스트 작성
- [ ] iOS/Android 양쪽 테스트
- [ ] 접근성 속성 추가

### **코드 리뷰 시**
- [ ] 함수형 컴포넌트 + 훅 사용
- [ ] StyleSheet.create 사용
- [ ] 하드코딩된 값 제거
- [ ] 한국어 주석 포함
- [ ] console.log 제거 (production)

### **출시 전 점검**
- [ ] 모든 Critical Issues 해결
- [ ] 인증 플로우 완전 동작
- [ ] 일기 CRUD 안정성 확인
- [ ] AI 분석 응답 처리
- [ ] 앱 아이콘 및 메타데이터 설정

---

## 🔍 **현재 인증 문제 디버깅 가이드**

### **Critical Issues 해결 방법**

#### **1. Android 프로필 저장 실패**
```typescript
// 📁 src/services/auth.ts - upsert 패턴 적용
const { data: profileData, error: profileError } = await supabase
  .from('profiles')
  .upsert([{
    id: authData.user.id,
    username: userData.username,
    email: userData.email,
    created_at: new Date().toISOString(),
  }])
  .select()
  .single();
```

#### **2. iOS 데이터 전송 문제 체크**
```bash
# 네트워크 상태 확인
- WiFi 연결 상태 점검
- 모바일 데이터 연결 테스트
- Supabase URL 접근 가능 여부 확인
```

#### **3. 실시간 디버깅 도구**
- **DebugScreen 위치**: `src/screens/auth/DebugScreen.tsx`
- **접근 방법**: 로그인 화면에서 🔧 디버그 버튼 클릭
- **기능**: Supabase 연결 테스트, 현재 사용자 세션 확인

### **Supabase 설정 확인 방법**
1. **프로젝트 접속**: https://app.supabase.com/project/auvlucrqmglxjuvagsvw
2. **인증 설정**: Authentication → Providers → Email 확인
3. **Rate Limit**: 개발 중 이메일 인증 한도 증가 또는 임시 해제
4. **RLS 정책**: profiles 테이블의 INSERT/SELECT 권한 확인

### **플랫폼별 테스트 체크리스트**
#### **Android**
- [ ] profiles 테이블 데이터 INSERT 성공
- [ ] 사용자명 저장 확인
- [ ] 세션 유지 테스트

#### **iOS**  
- [ ] Supabase 데이터 전송 성공
- [ ] 네트워크 권한 확인
- [ ] 인증 토큰 저장 확인

---

**📌 이 가이드는 MindMirror 앱의 일관된 코드 품질과 빠른 출시를 위한 실전 지침입니다.** 