import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { signOut, getCurrentUser } from '../services/auth';
import { analyzeJournal, getAIServiceStatus, isAIAnalysisAvailable } from '../services/aiService';
import { useAuth } from '../contexts/AuthContext';
import { Alert } from '../utils/alert';

export default function DebugScreen() {
  const { user, signOut: contextSignOut } = useAuth();
  const [debugInfo, setDebugInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const addToDebug = (message) => {
    setDebugInfo(prev => prev + '\n' + new Date().toLocaleTimeString() + ': ' + message);
    console.log('🔍 DEBUG:', message);
  };

  const testAuth = async () => {
    setLoading(true);
    addToDebug('=== 인증 테스트 시작 ===');
    
    try {
      const currentUser = await getCurrentUser();
      addToDebug(`현재 사용자: ${currentUser?.email || '없음'}`);
      addToDebug(`사용자 ID: ${currentUser?.id || '없음'}`);
      addToDebug(`이메일 확인: ${currentUser?.email_confirmed_at ? '완료' : '미완료'}`);
    } catch (error) {
      addToDebug(`인증 정보 조회 실패: ${error.message}`);
    }
    
    setLoading(false);
  };

  const testLogout = async () => {
    setLoading(true);
    addToDebug('=== 로그아웃 테스트 시작 ===');
    
    try {
      await contextSignOut();
      addToDebug('로그아웃 성공');
    } catch (error) {
      addToDebug(`로그아웃 실패: ${error.message}`);
    }
    
    setLoading(false);
  };

  const testAIService = async () => {
    setLoading(true);
    addToDebug('=== AI 서비스 테스트 시작 ===');
    
    try {
      const status = getAIServiceStatus();
      addToDebug(`AI 서비스 설정: ${JSON.stringify(status, null, 2)}`);
      
      const available = isAIAnalysisAvailable();
      addToDebug(`AI 분석 가능: ${available}`);
      
      if (available) {
        addToDebug('테스트 일기로 AI 분석 시도...');
        const testContent = '오늘은 정말 좋은 하루였다. 친구들과 만나서 즐거운 시간을 보냈고, 새로운 것을 배울 수 있어서 뿌듯했다.';
        
        const analysis = await analyzeJournal(testContent);
        addToDebug(`AI 분석 성공: ${analysis.emotions.map(e => e.name).join(', ')}`);
        addToDebug(`격려 메시지: ${analysis.encouragement}`);
      } else {
        addToDebug('AI API 키가 설정되지 않음');
      }
    } catch (error) {
      addToDebug(`AI 서비스 테스트 실패: ${error.message}`);
    }
    
    setLoading(false);
  };

  const testEnvironment = () => {
    addToDebug('=== 환경 변수 테스트 ===');
    
    // 플랫폼 감지
    const isWeb = typeof window !== 'undefined';
    addToDebug(`플랫폼: ${isWeb ? 'Web' : 'Mobile'}`);
    
    // 환경 변수 확인
    addToDebug(`NODE_ENV: ${process.env.NODE_ENV}`);
    
    if (isWeb) {
      addToDebug(`REACT_APP_SUPABASE_URL: ${process.env.REACT_APP_SUPABASE_URL ? '설정됨' : '없음'}`);
      addToDebug(`REACT_APP_OPENAI_API_KEY: ${process.env.REACT_APP_OPENAI_API_KEY ? '설정됨' : '없음'}`);
    }
    
    addToDebug(`EXPO_PUBLIC_SUPABASE_URL: ${process.env.EXPO_PUBLIC_SUPABASE_URL ? '설정됨' : '없음'}`);
    addToDebug(`EXPO_PUBLIC_OPENAI_API_KEY: ${process.env.EXPO_PUBLIC_OPENAI_API_KEY ? '설정됨' : '없음'}`);
  };

  const clearDebug = () => {
    setDebugInfo('');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔍 디버그 테스트</Text>
        <Text style={styles.subtitle}>웹/모바일 기능 테스트</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>현재 상태</Text>
        <Text style={styles.userInfo}>
          사용자: {user?.email || '로그인 필요'}
        </Text>
        <Text style={styles.userInfo}>
          플랫폼: {typeof window !== 'undefined' ? 'Web' : 'Mobile'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={testEnvironment}
          disabled={loading}
        >
          <Text style={styles.buttonText}>환경 변수 확인</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.secondaryButton]} 
          onPress={testAuth}
          disabled={loading}
        >
          <Text style={styles.buttonText}>인증 상태 확인</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.successButton]} 
          onPress={testAIService}
          disabled={loading}
        >
          <Text style={styles.buttonText}>AI 서비스 테스트</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.dangerButton]} 
          onPress={testLogout}
          disabled={loading || !user}
        >
          <Text style={styles.buttonText}>로그아웃 테스트</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.warningButton]} 
          onPress={clearDebug}
        >
          <Text style={styles.buttonText}>로그 지우기</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.debugContainer}>
        <Text style={styles.debugTitle}>디버그 로그:</Text>
        <ScrollView style={styles.debugScrollView}>
          <Text style={styles.debugText}>{debugInfo || '테스트 버튼을 눌러 로그를 확인하세요.'}</Text>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  userInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  buttonContainer: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 10,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#5856D6',
  },
  successButton: {
    backgroundColor: '#34C759',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
  },
  warningButton: {
    backgroundColor: '#FF9500',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  debugContainer: {
    margin: 20,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    minHeight: 200,
  },
  debugTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  debugScrollView: {
    maxHeight: 300,
    backgroundColor: '#f8f8f8',
    borderRadius: 4,
    padding: 10,
  },
  debugText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#333',
    lineHeight: 16,
  },
});
