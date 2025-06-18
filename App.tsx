import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';

// Context
import { AuthProvider, useAuth } from './src/contexts/AuthContext';

// Screens
import LoginScreen from './src/screens/auth/LoginScreen';
import SignupScreen from './src/screens/auth/SignupScreen';
import HomeScreen from './src/screens/diary/HomeScreen';
import DiaryWriteScreen from './src/screens/diary/DiaryWriteScreen';
import AnalyticsScreen from './src/screens/dashboard/AnalyticsScreen';
import SettingsScreen from './src/screens/settings/SettingsScreen';
import LoadingScreen from './src/screens/auth/LoadingScreen';

// Navigation Types
import { RootStackParamList, TabParamList } from './src/types/navigation';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// React Query 클라이언트 설정
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5분
      refetchOnWindowFocus: false, // 앱 포커스 시 자동 새로고침 비활성화
      refetchOnMount: false, // 마운트 시 자동 새로고침 제한
    },
    mutations: {
      retry: 1, // 뮤테이션 재시도 횟수 제한
      networkMode: 'offlineFirst', // 오프라인 우선 처리
    },
  },
});

// 메인 탭 네비게이션
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderTopColor: '#E5E5E7',
        },
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          tabBarLabel: '홈',
          tabBarIcon: ({ color, size }) => (
            // 실제 아이콘은 나중에 react-native-vector-icons로 대체
            <></>
          ),
        }}
      />
      <Tab.Screen 
        name="Diary" 
        component={DiaryWriteScreen}
        options={{
          tabBarLabel: '일기',
          tabBarIcon: ({ color, size }) => (
            <></>
          ),
        }}
      />
      <Tab.Screen 
        name="Analytics" 
        component={AnalyticsScreen}
        options={{
          tabBarLabel: '분석',
          tabBarIcon: ({ color, size }) => (
            <></>
          ),
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{
          tabBarLabel: '설정',
          tabBarIcon: ({ color, size }) => (
            <></>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// 인증 상태에 따른 네비게이션
function AppNavigator() {
  const { user, loading, initialized } = useAuth();

  // 초기화 중이거나 로딩 중일 때
  if (!initialized || loading) {
    return <LoadingScreen />;
  }

  // 인증되지 않은 경우
  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
      </Stack.Navigator>
    );
  }

  // 인증된 경우
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen 
        name="DiaryWrite" 
        component={DiaryWriteScreen}
        options={{
          headerShown: true,
          title: '일기 작성',
          headerBackTitle: '뒤로',
        }}
      />
    </Stack.Navigator>
  );
}

// 메인 앱 컴포넌트
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <AuthProvider>
            <NavigationContainer>
              <StatusBar style="auto" />
              <AppNavigator />
            </NavigationContainer>
          </AuthProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
