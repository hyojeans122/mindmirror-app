## 🔧 MindMirror 앱 오류 수정 가이드

### 📱 발견된 문제들
1. **Android에서 사용자 이름이 DB에 저장되지 않음**
2. **인증 메일 발송 실패** (Android, iOS, Web MVP 모두)
3. **iOS에서 회원가입 데이터가 전혀 안 넘어옴**

---

### 🛠️ 수정 사항

#### 1. **사용자 이름 저장 문제 해결**
- `auth.ts`에서 회원가입 시 `profiles` 테이블에 직접 저장하도록 수정
- `upsert` 사용으로 중복 처리 방지

#### 2. **TypeScript 호환성 개선**
- 모든 auth 관련 화면을 `.tsx`로 변환
- 타입 안전성 강화 및 디버깅 로그 추가

#### 3. **디버그 기능 추가**
- 개발용 디버그 화면 생성 (`DebugScreen.tsx`)
- 실시간 연결 상태 확인 및 테스트 기능

---

### 🔍 **Supabase 인증 메일 설정 확인 방법**

#### **1단계: Supabase 대시보드 확인**
1. https://app.supabase.com 접속
2. 프로젝트 선택: `auvlucrqmglxjuvagsvw`
3. **Authentication** → **Providers** → **Email** 클릭

#### **2단계: 설정 확인**
- ✅ **Enable email confirmations** 체크되어 있는지 확인
- ⚠️ **Confirm email** 옵션이 체크되어 있다면 **개발 중에는 해제**
- 📧 **SMTP settings** 확인 (기본 SMTP vs 사용자 정의)

#### **3단계: Rate Limit 확인**
- **Authentication** → **Settings** → **Rate Limits** 확인
- 개발 중에는 limit 증가 또는 일시 해제

---

### 🚀 **테스트 방법**

#### **1. 앱 실행 후 디버그 화면 접속**
```bash
# React Native 앱 시작
cd "C:\Users\user\project_IOI\mindmirror-app"
npm start
```

#### **2. 로그인 화면에서 디버그 버튼 클릭**
- 개발 모드에서만 표시되는 🔧 디버그 버튼
- Supabase 연결 상태 확인
- Profiles 테이블 접근 테스트

#### **3. 회원가입 테스트**
1. 새로운 이메일로 회원가입 시도
2. 콘솔 로그 확인 (디버깅 정보)
3. Supabase 대시보드에서 데이터 확인

---

### 📋 **체크리스트**

#### **Supabase 설정**
- [ ] Email confirmation 설정 확인
- [ ] SMTP 설정 확인  
- [ ] Rate limit 설정 확인
- [ ] Profiles 테이블 구조 확인

#### **앱 테스트**
- [ ] Android 회원가입 → 사용자 이름 저장 확인
- [ ] iOS 회원가입 → 데이터 전송 확인
- [ ] 인증 메일 발송 확인
- [ ] 디버그 화면에서 연결 상태 확인

---

### 🔗 **참고 링크**
- [Supabase 대시보드](https://app.supabase.com)
- [Supabase Auth 문서](https://supabase.com/docs/guides/auth)

---

### 💡 **다음 단계**
1. 현재 수정사항으로 앱 테스트
2. 인증 메일 설정 Supabase에서 확인
3. 추가 문제 발견 시 디버그 정보 수집
