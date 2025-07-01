import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { Alert } from 'react-native';

// Context
import { AuthProvider } from './src/contexts/AuthContext';

// Navigation
import AppNavigator from './src/navigation/AppNavigator';

// Deep Link Service
import { setupDeepLinkListener } from './src/services/deepLinkService';

// React Query 클라이언트 설정
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5분
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
    mutations: {
      retry: 1,
      networkMode: 'offlineFirst',
    },
  },
});

// 메인 앱 컴포넌트
export default function App() {
  useEffect(() => {
    // Deep Link 리스너 설정
    const subscription = setupDeepLinkListener((result) => {
      console.log('🔗 [APP] Deep Link 결과:', result);
      
      if (result.success) {
        console.log('🔗 [APP] Google 로그인 성공:', result.user?.email);
        Alert.alert(
          '로그인 성공!', 
          `환영합니다, ${result.user?.email}님!`,
          [{ text: '확인' }]
        );
      } else if (result.error) {
        console.error('🔗 [APP] Google 로그인 실패:', result.error);
        Alert.alert(
          '로그인 실패', 
          result.error,
          [{ text: '확인' }]
        );
      }
    });

    // 컴포넌트 언마운트 시 리스너 제거
    return () => {
      subscription?.remove();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <AuthProvider>
            <StatusBar style="auto" />
            <AppNavigator />
          </AuthProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
