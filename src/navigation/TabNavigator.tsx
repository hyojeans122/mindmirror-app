// MindMirror - 탭 네비게이션 설정
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';

// 화면 컴포넌트들
import HomeScreen from '../screens/diary/HomeScreen';
import CalendarScreen from '../screens/diary/CalendarScreen';
import DiaryScreen from '../screens/diary/DiaryWriteScreen.js';
import DiaryDetailScreen from '../screens/diary/DiaryDetailScreen';
import AIAnalysisResultScreen from '../screens/analysis/AIAnalysisResultScreen';
import AnalyticsScreen from '../screens/dashboard/AnalyticsScreen.js';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import SettingsScreen from '../screens/settings/SettingsScreen.js';
import DebugScreen from '../screens/auth/DebugScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// 홈 스택 네비게이터 (홈 관련 화면들)
function HomeStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="CalendarView" component={CalendarScreen} />
      <Stack.Screen name="DiaryWrite" component={DiaryScreen} />
      <Stack.Screen name="DiaryDetail" component={DiaryDetailScreen} />
      <Stack.Screen name="AIAnalysisResult" component={AIAnalysisResultScreen} />
    </Stack.Navigator>
  );
}

// 일기 스택 네비게이터 (일기 작성 관련 화면들)
function DiaryStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="DiaryMain" component={DiaryScreen} />
      <Stack.Screen name="DiaryDetail" component={DiaryDetailScreen} />
      <Stack.Screen name="AIAnalysisResult" component={AIAnalysisResultScreen} />
    </Stack.Navigator>
  );
}

// 분석 스택 네비게이터 (분석 관련 화면들)
function AnalysisStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="AnalysisMain" component={DashboardScreen} />
      <Stack.Screen name="AnalyticsLegacy" component={AnalyticsScreen} />
      <Stack.Screen name="DiaryDetail" component={DiaryDetailScreen} />
    </Stack.Navigator>
  );
}

// 설정 스택 네비게이터 (설정 관련 화면들)
function SettingsStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="SettingsMain" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// 메인 탭 네비게이터
export default function TabNavigator() {
  return (
    <Tab.Navigator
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
        component={HomeStackNavigator}
        options={{
          title: '홈',
        }}
      />
      <Tab.Screen
        name="Diary"
        component={DiaryStackNavigator}
        options={{
          title: '일기',
        }}
      />
      <Tab.Screen
        name="Analysis"
        component={AnalysisStackNavigator}
        options={{
          title: '분석',
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStackNavigator}
        options={{
          title: '설정',
        }}
      />
      {/* 디버그 탭 - 개발용 */}
      <Tab.Screen
        name="Debug"
        component={DebugScreen}
        options={{
          title: '디버그',
          tabBarBadge: Platform.OS === 'web' ? 'WEB' : Platform.OS === 'android' ? 'AND' : 'iOS',
          tabBarBadgeStyle: {
            backgroundColor: Platform.OS === 'web' ? '#007AFF' : Platform.OS === 'android' ? '#3DDC84' : '#FF3B30',
            color: '#fff',
            fontSize: 9,
            minWidth: 18,
            height: 14,
          },
        }}
      />
    </Tab.Navigator>
  );
}
