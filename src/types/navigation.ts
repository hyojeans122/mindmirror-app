// MindMirror - Navigation Types
import { NavigatorScreenParams } from '@react-navigation/native';

// Diary 타입 정의
export interface Diary {
  id: string;
  title: string;
  content: string;
  entry_date: string;
  mood_score?: number;
  emotions?: any;
  ai_analysis?: any;
  is_analyzed?: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
}

// Root Stack Navigator Types
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<TabParamList>;
};

// Auth Stack Navigator Types
export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  Debug: undefined;
};

// Tab Navigator Types
export type TabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Diary: NavigatorScreenParams<DiaryStackParamList>;
  Analysis: NavigatorScreenParams<AnalysisStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
  Debug: undefined;
};

// Individual Stack Types
export type HomeStackParamList = {
  HomeMain: undefined;
  CalendarView: undefined;
  DiaryWrite: {
    date?: string;
    diaryId?: string;
  };
  DiaryDetail: {
    diary: Diary;
  };
  AIAnalysisResult: {
    analysisResult: {
      emotions: Array<{
        name: string;
        description: string;
      }>;
      summary: string;
      reflection: string;
      reflectionQuestions?: string[];
      encouragement: string;
      mood_score?: number;
    };
    diaryTitle: string;
    diaryId?: string;
  };
};

export type DiaryStackParamList = {
  DiaryMain: undefined;
  DiaryDetail: {
    diary: Diary;
  };
  AIAnalysisResult: {
    analysisResult: {
      emotions: Array<{
        name: string;
        description: string;
      }>;
      summary: string;
      reflection: string;
      reflectionQuestions?: string[];
      encouragement: string;
      mood_score?: number;
    };
    diaryTitle: string;
    diaryId?: string;
  };
};

export type AnalysisStackParamList = {
  AnalysisMain: undefined;
  DiaryDetail: {
    diary: Diary;
  };
  AIAnalysisResult: {
    analysisResult: {
      emotions: Array<{
        name: string;
        description: string;
      }>;
      summary: string;
      reflection: string;
      reflectionQuestions?: string[];
      encouragement: string;
      mood_score?: number;
    };
    diaryTitle: string;
    diaryId?: string;
  };
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
};

// Screen Props Types
export type ScreenProps<T extends keyof any> = {
  navigation: any;
  route: {
    params: T;
  };
};
