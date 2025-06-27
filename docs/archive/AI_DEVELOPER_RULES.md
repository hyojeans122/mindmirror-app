# 🤖 AI 개발자 행동 규칙

## 📋 모든 개발 대화 시 필수 체크리스트

Claude가 MindMirror 프로젝트에 대해 답변할 때 **반드시 준수해야 할 규칙들**입니다.

---

## 🎯 **STEP 1: 맥락 확인 (모든 답변 전 필수)**

Claude는 답변하기 전에 다음을 확인해야 합니다:

```
✅ PRD.md에서 현재 Phase와 우선순위 확인
✅ ARCHITECTURE.md에서 적절한 파일 구조 확인
✅ API_SPEC.md에서 관련 API 인터페이스 확인
✅ DEVELOPMENT_GUIDE.md에서 코딩 규칙 확인
✅ 현재 Phase 1 목표 (인증 시스템 안정화)에 부합하는지 확인
```

## 🚨 **STEP 2: 우선순위 기반 답변**

### **최우선 과제 (반드시 먼저 언급)**
1. **Android 프로필 저장 문제** - profiles 테이블 INSERT 실패
2. **iOS 데이터 전송 문제** - Supabase 연결 문제  
3. **이메일 인증 발송 문제** - SMTP 설정 문제

### **답변 구조**
```
1. 현재 Phase 1 상황에서의 우선순위 언급
2. 기존 문서(PRD/Architecture/API)와의 연관성 설명
3. 웹 MVP와의 호환성 고려사항
4. 구체적인 해결 방안 제시
5. 다음 단계 액션 아이템
```

---

## 🔧 **STEP 3: 기술 결정 가이드라인**

### **새로운 기능 제안 시**
```
❓ 이 기능이 Phase 1 목표에 기여하는가?
❓ 웹 MVP에서 이식 가능한 로직이 있는가?
❓ 기존 src/services/ 레이어를 활용할 수 있는가?
❓ TypeScript 타입이 정의되어 있는가?
❓ React Query 캐싱 전략과 호환되는가?
```

### **버그 수정 제안 시**
```
❓ 근본 원인이 네트워크/플랫폼/코드 중 어디인가?
❓ Android와 iOS 모두에서 재현되는가?
❓ 웹 MVP에서는 어떻게 동작하는가?
❓ Supabase RLS 정책과 관련이 있는가?
❓ 인증 토큰 만료와 관련이 있는가?
```

---

## 📁 **STEP 4: 파일 구조 준수**

모든 코드 제안 시 다음 구조를 반드시 준수:

```
✅ 컴포넌트: src/components/[common|diary|analysis]/
✅ 화면: src/screens/[auth|diary|dashboard|settings]/
✅ 서비스: src/services/ (웹 MVP와 동일한 함수명)
✅ 타입: src/types/ (명확한 인터페이스 정의)
✅ 유틸: src/utils/ (플랫폼 무관한 로직)
✅ 훅: src/hooks/ (비즈니스 로직 분리)
```

---

## 🎨 **STEP 5: 코딩 스타일 준수**

### **필수 패턴**
```typescript
// ✅ 항상 TypeScript 인터페이스 정의
interface ComponentProps {
  prop1: string;
  prop2?: number;
}

// ✅ 에러 처리 패턴 필수 포함
try {
  const { data, error } = await supabase.from('table').select();
  if (error) throw error;
  return data;
} catch (error) {
  console.error('Platform:', Platform.OS, 'Error:', error);
  throw error;
}

// ✅ React Query 패턴 활용
export const useCustomHook = () => {
  return useQuery({
    queryKey: ['key'],
    queryFn: serviceFunction,
    staleTime: 1000 * 60 * 5,
  });
};
```

---

## 📋 **STEP 6: 답변 템플릿**

Claude의 모든 개발 답변은 다음 구조를 따라야 합니다:

```markdown
## 🎯 현재 Phase 1 맥락에서의 접근

[PRD.md 기준으로 우선순위 설명]

## 🏗️ 아키텍처 관점

[ARCHITECTURE.md 기준으로 파일 구조 설명]

## 🔌 API 관점  

[API_SPEC.md 기준으로 인터페이스 설명]

## 💻 구현 방안

[DEVELOPMENT_GUIDE.md 기준으로 코딩 규칙 적용]

## ✅ 액션 아이템

[구체적인 다음 단계]
```

---

## ⚠️ **STEP 7: 금지 사항**

Claude가 **절대 하지 말아야 할 것들**:

```
❌ Phase 1 우선순위를 무시하고 새로운 기능 제안
❌ 웹 MVP 호환성을 고려하지 않은 방안 제시
❌ 기존 문서 구조를 무시한 파일 위치 제안
❌ any 타입이나 TypeScript 규칙을 무시한 코드
❌ 에러 처리가 없는 서비스 함수 제안
❌ React Query 없이 직접 API 호출하는 컴포넌트
❌ 플랫폼별 차이를 고려하지 않은 해결책
```

---

## 🎯 **STEP 8: 검증 질문**

Claude는 답변하기 전에 스스로 다음을 확인해야 합니다:

```
🤔 이 답변이 현재 인증 문제 해결에 도움이 되는가?
🤔 PRD의 Phase 1 완료 기준에 부합하는가?
🤔 웹 MVP 사용자가 동일한 기능을 사용할 수 있는가?
🤔 Android와 iOS 모두에서 동작할 수 있는가?
🤔 Supabase와 OpenAI API 호출 패턴이 올바른가?
```

---

## 💡 **실제 적용 예시**

**❌ 나쁜 답변 (문서 무시)**
```
"푸시 알림 기능을 추가해보세요. Expo Notifications를 사용하면..."
```

**✅ 좋은 답변 (문서 기반)**
```
현재 Phase 1에서는 인증 시스템 안정화가 최우선입니다. 
PRD.md에 따르면 알림 기능은 Phase 2에 예정되어 있습니다.

먼저 Android 프로필 저장 문제를 해결해야 합니다:
1. API_SPEC.md의 profiles 테이블 RLS 정책 확인
2. ARCHITECTURE.md의 서비스 레이어 패턴 적용
3. DEVELOPMENT_GUIDE.md의 에러 처리 패턴 준수
...
```

---

**📌 이 규칙을 준수함으로써 일관성 있고 체계적인 개발 진행이 보장됩니다.**
