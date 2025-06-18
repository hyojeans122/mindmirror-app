// MindMirror Mobile - React Navigation 타입 정의

export type RootStackParamList = {
  // 인증 관련
  Auth: undefined;
  
  // 메인 앱
  Main: undefined;
};

export type MainStackParamList = {
  // 메인 탭 네비게이션
  MainTabs: undefined;
  
  // 일기 관련
  DiaryDetail: { diaryId: string };
  DiaryEdit: { diaryId?: string; date?: string };
  DiaryAnalysis: { diaryId: string };
  
  // 설정 관련
  Profile: undefined;
  AppSettings: undefined;
  About: undefined;
  
  // 개발자 도구
  Debug: undefined;
  
  // 기타
  Splash: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  Loading: undefined;
  Debug: undefined;
  ForgotPassword: undefined;
};

export type TabParamList = {
  Home: undefined;
  Diary: undefined;
  Analysis: undefined;
  Settings: undefined;
  Debug: undefined;
};

// 네비게이션 프롭 타입
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

export type RootStackNavigationProp = StackNavigationProp<RootStackParamList>;
export type MainStackNavigationProp = StackNavigationProp<MainStackParamList>;
export type TabNavigationProp = BottomTabNavigationProp<TabParamList>;

// 라우트 프롭 타입
import { RouteProp } from '@react-navigation/native';

export type DiaryDetailRouteProp = RouteProp<MainStackParamList, 'DiaryDetail'>;
export type DiaryEditRouteProp = RouteProp<MainStackParamList, 'DiaryEdit'>;
export type DiaryAnalysisRouteProp = RouteProp<MainStackParamList, 'DiaryAnalysis'>;
