기를 작성할 수 있습니다"
  accessibilityRole="button"
  onPress={handleWriteDiary}
>
  <Text>일기 쓰기</Text>
</TouchableOpacity>
```

### **4. 플랫폼별 UI 차이점**
```typescript
// 플랫폼별 조건부 스타일링
const styles = StyleSheet.create({
  button: {
    ...Platform.select({
      ios: {
        backgroundColor: '#007AFF',
        borderRadius: 8,
      },
      android: {
        backgroundColor: '#2196F3',
        borderRadius: 4,
        elevation: 2,
      },
    }),
  },
});
```

---

## 🔧 서비스 레이어 개발

### **1. API 호출 패턴**
```typescript
// ✅ 표준 서비스 함수 구조
export const createDiary = async (diaryData: CreateDiaryRequest): Promise<Diary> => {
  try {
    // 1. 입력 검증
    if (!diaryData.title || !diaryData.content) {
      throw new Error('제목과 내용은 필수입니다.');
    }
    
    // 2. API 호출
    const { data, error } = await supabase
      .from('diaries')
      .insert([{
        ...diaryData,
        user_id: await getCurrentUserId(),
      }])
      .select()
      .single();
    
    // 3. 에러 처리
    if (error) {
      console.error('Diary creation error:', error);
      throw new Error(`일기 생성 실패: ${error.message}`);
    }
    
    // 4. 성공 로깅
    console.log('✅ Diary created successfully:', data.id);
    
    return data;
  } catch (error) {
    // 5. 에러 로깅 및 재전파
    console.error('createDiary failed:', error);
    throw error;
  }
};
```

### **2. React Query 통합**
```typescript
// ✅ 커스텀 훅 패턴
export const useDiaries = (userId: string) => {
  return useQuery({
    queryKey: ['diaries', userId],
    queryFn: () => getDiaries(userId),
    staleTime: 1000 * 60 * 5, // 5분
    cacheTime: 1000 * 60 * 30, // 30분
    retry: 2,
    enabled: !!userId,
  });
};

export const useCreateDiary = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createDiary,
    onSuccess: (newDiary) => {
      // 캐시 업데이트
      queryClient.invalidateQueries(['diaries']);
      console.log('✅ Diary created and cache updated');
    },
    onError: (error) => {
      console.error('❌ Diary creation failed:', error);
    },
  });
};
```

### **3. 오프라인 지원**
```typescript
// AsyncStorage를 활용한 오프라인 저장
import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveDraftDiary = async (diary: Partial<Diary>) => {
  try {
    const draftKey = `diary_draft_${diary.entry_date}`;
    await AsyncStorage.setItem(draftKey, JSON.stringify(diary));
    console.log('✅ Draft saved offline');
  } catch (error) {
    console.error('❌ Failed to save draft:', error);
  }
};

export const getDraftDiary = async (entryDate: string): Promise<Partial<Diary> | null> => {
  try {
    const draftKey = `diary_draft_${entryDate}`;
    const draft = await AsyncStorage.getItem(draftKey);
    return draft ? JSON.parse(draft) : null;
  } catch (error) {
    console.error('❌ Failed to get draft:', error);
    return null;
  }
};
```

---

## 🧪 테스트 가이드라인

### **1. 단위 테스트**
```typescript
// __tests__/services/auth.test.ts
import { signUp, signIn } from '../src/services/auth';

describe('Auth Service', () => {
  test('signUp should create user successfully', async () => {
    const userData = {
      email: 'test@example.com',
      password: 'password123',
      username: 'testuser',
    };
    
    const result = await signUp(userData);
    
    expect(result.user).toBeDefined();
    expect(result.user.email).toBe(userData.email);
  });
  
  test('signIn should authenticate user', async () => {
    const credentials = {
      email: 'test@example.com',
      password: 'password123',
    };
    
    const result = await signIn(credentials);
    
    expect(result.session).toBeDefined();
    expect(result.user.email).toBe(credentials.email);
  });
});
```

### **2. 컴포넌트 테스트**
```typescript
// __tests__/components/DiaryCard.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import DiaryCard from '../src/components/diary/DiaryCard';

describe('DiaryCard', () => {
  const mockDiary = {
    id: '1',
    title: 'Test Diary',
    content: 'Test content',
    entry_date: '2024-06-22',
    mood_score: 4,
  };
  
  test('renders diary information correctly', () => {
    const { getByText } = render(
      <DiaryCard diary={mockDiary} onPress={jest.fn()} />
    );
    
    expect(getByText('Test Diary')).toBeTruthy();
    expect(getByText('Test content')).toBeTruthy();
  });
  
  test('calls onPress when card is tapped', () => {
    const mockOnPress = jest.fn();
    const { getByTestId } = render(
      <DiaryCard diary={mockDiary} onPress={mockOnPress} />
    );
    
    fireEvent.press(getByTestId('diary-card'));
    expect(mockOnPress).toHaveBeenCalledWith(mockDiary);
  });
});
```

### **3. E2E 테스트 시나리오**
```typescript
// e2e/auth.e2e.js
describe('Authentication Flow', () => {
  beforeAll(async () => {
    await device.launchApp();
  });
  
  it('should complete signup flow', async () => {
    // 회원가입 버튼 탭
    await element(by.id('signup-button')).tap();
    
    // 이메일 입력
    await element(by.id('email-input')).typeText('test@example.com');
    
    // 비밀번호 입력
    await element(by.id('password-input')).typeText('password123');
    
    // 사용자명 입력
    await element(by.id('username-input')).typeText('testuser');
    
    // 가입 완료
    await element(by.id('submit-button')).tap();
    
    // 성공 확인
    await expect(element(by.id('home-screen'))).toBeVisible();
  });
});
```

---

## 🔍 디버깅 및 로깅

### **1. 로깅 시스템**
```typescript
// utils/logger.ts
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
} as const;

const currentLogLevel = __DEV__ ? LOG_LEVELS.DEBUG : LOG_LEVELS.ERROR;

export const logger = {
  error: (message: string, data?: any) => {
    if (currentLogLevel >= LOG_LEVELS.ERROR) {
      console.error(`🔴 [ERROR] ${message}`, data);
    }
  },
  
  warn: (message: string, data?: any) => {
    if (currentLogLevel >= LOG_LEVELS.WARN) {
      console.warn(`🟡 [WARN] ${message}`, data);
    }
  },
  
  info: (message: string, data?: any) => {
    if (currentLogLevel >= LOG_LEVELS.INFO) {
      console.log(`🔵 [INFO] ${message}`, data);
    }
  },
  
  debug: (message: string, data?: any) => {
    if (currentLogLevel >= LOG_LEVELS.DEBUG) {
      console.log(`🟢 [DEBUG] ${message}`, data);
    }
  },
};
```

### **2. 네트워크 디버깅**
```typescript
// 네트워크 요청 로깅
const logNetworkRequest = (url: string, method: string, data?: any) => {
  logger.debug(`📡 API ${method} ${url}`, data);
};

const logNetworkResponse = (url: string, status: number, data?: any) => {
  if (status >= 200 && status < 300) {
    logger.info(`✅ API Success ${status} ${url}`, data);
  } else {
    logger.error(`❌ API Error ${status} ${url}`, data);
  }
};
```

### **3. 플랫폼별 디버깅**
```typescript
// 플랫폼별 정보 수집
const getDebugInfo = () => {
  return {
    platform: Platform.OS,
    version: Platform.Version,
    dimensions: Dimensions.get('window'),
    isTablet: DeviceInfo.isTablet(),
    appVersion: Constants.nativeAppVersion,
    buildNumber: Constants.nativeBuildVersion,
  };
};

// 에러 리포팅
const reportError = (error: Error, context?: string) => {
  const debugInfo = getDebugInfo();
  
  logger.error('Unhandled Error', {
    error: error.message,
    stack: error.stack,
    context,
    debugInfo,
  });
  
  // 프로덕션에서는 크래시 리포팅 서비스로 전송
  if (!__DEV__) {
    // Crashlytics.recordError(error);
  }
};
```

---

## 🚀 배포 및 릴리스

### **1. 빌드 설정**
```javascript
// app.config.js
export default {
  expo: {
    name: 'MindMirror',
    slug: 'mindmirror-app',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    updates: {
      fallbackToCacheTimeout: 0,
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.mindmirror.app',
      buildNumber: '1',
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#FFFFFF',
      },
      package: 'com.mindmirror.app',
      versionCode: 1,
    },
  },
};
```

### **2. 환경별 설정**
```typescript
// config/environment.ts
const ENV = {
  development: {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL_DEV,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY_DEV,
    OPENAI_API_KEY: process.env.EXPO_PUBLIC_OPENAI_API_KEY_DEV,
    API_BASE_URL: 'http://localhost:3000',
  },
  production: {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    OPENAI_API_KEY: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
    API_BASE_URL: 'https://api.mindmirror.app',
  },
};

export const config = ENV[process.env.NODE_ENV || 'development'];
```

### **3. 릴리스 체크리스트**
```
□ 모든 테스트 통과 확인
□ 성능 최적화 완료
□ 앱 아이콘 및 스플래시 이미지 준비
□ 개인정보처리방침 및 이용약관 업데이트
□ 스토어 메타데이터 준비 (제목, 설명, 스크린샷)
□ 베타 테스트 완료 및 피드백 반영
□ 프로덕션 환경 변수 설정
□ 크래시 리포팅 도구 연동
□ 분석 도구 연동 (Firebase Analytics 등)
□ 최종 빌드 테스트 (release 모드)
```

---

## 📞 협업 가이드라인

### **1. Git 워크플로우**
```bash
# 브랜치 명명 규칙
feature/auth-google-oauth
fix/diary-save-error
hotfix/critical-crash-fix
release/v1.0.0

# 커밋 메시지 규칙
feat: Google OAuth 로그인 기능 추가
fix: Android에서 프로필 저장 실패 문제 해결
docs: API 명세서 업데이트
test: 일기 생성 단위 테스트 추가
refactor: 인증 서비스 코드 정리
style: ESLint 규칙에 따른 코드 포맷팅
chore: 의존성 라이브러리 업데이트
```

### **2. 코드 리뷰 체크리스트**
```
□ 기능이 PRD의 요구사항을 충족하는가?
□ ARCHITECTURE.md의 폴더 구조를 따르는가?
□ API_SPEC.md의 인터페이스를 준수하는가?
□ TypeScript 타입이 명확하게 정의되었는가?
□ 에러 처리가 적절하게 구현되었는가?
□ 테스트 코드가 포함되었는가?
□ 성능에 영향을 주는 요소는 없는가?
□ 플랫폼별 차이점이 고려되었는가?
□ 접근성이 고려되었는가?
□ 문서 업데이트가 필요한가?
```

### **3. 이슈 트래킹**
```markdown
# 이슈 템플릿

## 🐛 버그 리포트
**환경**
- 플랫폼: iOS/Android/Web
- 기기: iPhone 14 Pro / Galaxy S23
- 앱 버전: 1.0.0
- OS 버전: iOS 16.5 / Android 13

**재현 단계**
1. 앱 실행
2. 로그인 화면에서 Google 로그인 탭
3. ...

**예상 동작**
Google OAuth 로그인이 정상적으로 진행되어야 함

**실제 동작**
로그인 버튼을 눌러도 반응이 없음

**스크린샷/로그**
[스크린샷 첨부]
[에러 로그 첨부]
```

---

## 📊 성능 최적화 가이드

### **1. 렌더링 최적화**
```typescript
// ✅ React.memo 사용
const DiaryCard = React.memo(({ diary, onPress }: DiaryCardProps) => {
  return (
    <TouchableOpacity onPress={() => onPress(diary)}>
      <Text>{diary.title}</Text>
    </TouchableOpacity>
  );
});

// ✅ useCallback 사용
const DiaryList = ({ diaries }: { diaries: Diary[] }) => {
  const handleDiaryPress = useCallback((diary: Diary) => {
    navigation.navigate('DiaryDetail', { diaryId: diary.id });
  }, [navigation]);
  
  return (
    <FlatList
      data={diaries}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <DiaryCard diary={item} onPress={handleDiaryPress} />
      )}
    />
  );
};
```

### **2. 이미지 최적화**
```typescript
// ✅ 적절한 이미지 크기 및 포맷
<Image
  source={{ uri: imageUrl }}
  style={styles.image}
  resizeMode="cover"
  defaultSource={require('../assets/placeholder.png')}
  loadingIndicatorSource={require('../assets/loading.png')}
/>

// ✅ 이미지 캐싱
import FastImage from 'react-native-fast-image';

<FastImage
  style={styles.image}
  source={{
    uri: imageUrl,
    priority: FastImage.priority.normal,
    cache: FastImage.cacheControl.immutable,
  }}
  resizeMode={FastImage.resizeMode.cover}
/>
```

### **3. 번들 크기 최적화**
```typescript
// ✅ 동적 import 사용
const LazyAnalyticsScreen = React.lazy(() => 
  import('../screens/dashboard/AnalyticsScreen')
);

// ✅ 라이브러리 선별적 import
import { format } from 'date-fns/format';
import { ko } from 'date-fns/locale/ko';

// ❌ 전체 라이브러리 import 지양
import * as dateFns from 'date-fns';
```

---

**📌 이 가이드라인은 프로젝트 진행에 따라 지속적으로 업데이트됩니다.**
**모든 개발자는 이 가이드라인을 숙지하고 준수해야 합니다.**
