// MindMirror - 기본 네비게이션 설정
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { RootStackParamList, TabParamList } from '../types';

// 실제 화면 컴포넌트들
import HomeScreen from '../screens/diary/HomeScreen';
import DiaryScreen from '../screens/diary/DiaryWriteScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import AuthScreen from '../screens/AuthScreen';
import DebugScreen from '../screens/auth/DebugScreen';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// 메인 탭 네비게이터 - 앱의 주요 화면들을 탭으로 구성
function MainTabNavigator() {
  const TabNavigator = Tab.Navigator as any; // 타입스크립트 오류 임시 해결
  return (
    <TabNavigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Diary') {
            iconName = focused ? 'book' : 'book-outline';
          } else if (route.name === 'Analysis') {
            iconName = focused ? 'analytics' : 'analytics-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          } else if (route.name === 'Debug') {
            iconName = focused ? 'bug' : 'bug-outline';
          } else {
            iconName = 'ellipse-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: '홈',
        }}
      />
      <Tab.Screen
        name="Diary"
        component={DiaryScreen}
        options={{
          title: '일기',
        }}
      />
      <Tab.Screen
        name="Analysis"
        component={AnalysisScreen}
        options={{
          title: '분석',
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: '설정',
        }}
      />
      {/* 디버그 탭 - 모든 플랫폼에서 표시 */}
      <Tab.Screen
        name="Debug"
        component={DebugScreen}
        options={{
          title: '디버그',
          tabBarBadge: Platform.OS === 'web' ? 'WEB' : Platform.OS === 'android' ? 'AND' : 'iOS', // 플랫폼별 표시
          tabBarBadgeStyle: {
            backgroundColor: Platform.OS === 'web' ? '#007AFF' : Platform.OS === 'android' ? '#3DDC84' : '#FF3B30',
            color: '#fff',
            fontSize: 9,
            minWidth: 18,
            height: 14,
          },
        }}
      />
    </TabNavigator>
  );
}

// 메인 스택 네비게이터 - 탭 네비게이터와 추가 화면들을 관리
function MainStackNavigator() {
  const StackNavigator = Stack.Navigator as any; // 타입스크립트 오류 임시 해결
  return (
    <StackNavigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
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
    </StackNavigator>
  );
}

// 루트 네비게이터 - 인증과 메인 앱 영역을 관리
export default function AppNavigator() {
  const RootStackNavigator = Stack.Navigator as any; // 타입스크립트 오류 임시 해결
  return (
    <NavigationContainer>
      <RootStackNavigator
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="Main" component={MainStackNavigator} />
      </RootStackNavigator>
    </NavigationContainer>
  );
}
