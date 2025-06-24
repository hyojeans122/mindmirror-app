// MindMirror - 루트 네비게이션 설정
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Types
import { RootStackParamList } from '../types/navigation';

// Context
import { useAuth } from '../contexts/AuthContext';

// 네비게이터들
import AuthNavigator from './AuthNavigator';
import TabNavigator from './TabNavigator';

// 화면
import LoadingScreen from '../screens/auth/LoadingScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

// 루트 네비게이터 - 인증과 메인 앱 영역을 관리
export default function AppNavigator() {
  const { user, loading, initialized } = useAuth();

  // 초기화 중이거나 로딩 중일 때
  if (!initialized || loading) {
    return (
      <NavigationContainer>
        <LoadingScreen />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {user ? (
          // 인증된 사용자: 메인 앱
          <Stack.Screen name="Main" component={TabNavigator} />
        ) : (
          // 인증되지 않은 사용자: 인증 화면
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
