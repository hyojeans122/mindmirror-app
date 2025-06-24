// MindMirror - 인증 네비게이션 설정
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// 인증 관련 화면들
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import DebugScreen from '../screens/auth/DebugScreen';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen 
        name="Debug" 
        component={DebugScreen}
        options={{
          headerShown: true,
          title: '🔍 디버그 모드',
          headerStyle: {
            backgroundColor: '#f8f9fa',
          },
          headerTintColor: '#333',
        }}
      />
    </Stack.Navigator>
  );
}
