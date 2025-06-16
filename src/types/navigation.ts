// MindMirror Mobile - React Navigation 타입 정의

export type RootStackParamList = {
  // 메인 탭 네비게이션
  MainTabs: undefined;
  
  // 인증 관련
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  
  // 일기 관련
  DiaryDetail: { diaryId: string };
  DiaryEdit: { diaryId?: string; date?: string };
  DiaryAnalysis: { diaryId: string };
  
  // 설정 관련
  Profile: undefined;
  AppSettings: undefined;
  About: undefined;
  
  // 기타
  Splash: undefined;
};

export type TabParamList = {
  Home: undefined;
  Analytics: undefined;
  Calendar: undefined;
  Settings: undefined;
};

// 네비게이션 프롭 타입
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

export type RootStackNavigationProp = StackNavigationProp<RootStackParamList>;
export type TabNavigationProp = BottomTabNavigationProp<TabParamList>;

// 라우트 프롭 타입
import { RouteProp } from '@react-navigation/native';

export type DiaryDetailRouteProp = RouteProp<RootStackParamList, 'DiaryDetail'>;
export type DiaryEditRouteProp = RouteProp<RootStackParamList, 'DiaryEdit'>;
export type DiaryAnalysisRouteProp = RouteProp<RootStackParamList, 'DiaryAnalysis'>;
