import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { testSupabaseConnection, getCurrentUser, getSession } from '../../services/auth';
import { supabase } from '../../services/supabase';

export default function DebugScreen() {
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string>('Unknown');
  const [userInfo, setUserInfo] = useState<any>(null);
  const [sessionInfo, setSessionInfo] = useState<any>(null);

  useEffect(() => {
    checkInitialStatus();
  }, []);

  const checkInitialStatus = async () => {
    try {
      const isConnected = await testSupabaseConnection();
      setConnectionStatus(isConnected ? 'Connected' : 'Disconnected');
      
      const user = await getCurrentUser();
      setUserInfo(user);
      
      const session = await getSession();
      setSessionInfo(session);
    } catch (error) {
      console.error('Initial status check failed:', error);
    }
  };

  const testConnection = async () => {
    setLoading(true);
    try {
      const isConnected = await testSupabaseConnection();
      setConnectionStatus(isConnected ? 'Connected' : 'Disconnected');
      Alert.alert('연결 테스트', isConnected ? '연결 성공!' : '연결 실패!');
    } catch (error: any) {
      Alert.alert('연결 오류', error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkProfiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .limit(5);
      
      if (error) {
        Alert.alert('프로필 조회 실패', error.message);
      } else {
        Alert.alert('프로필 조회 성공', `${data.length}개 프로필 발견`);
        console.log('📊 프로필 데이터:', data);
      }
    } catch (error: any) {
      Alert.alert('프로필 조회 오류', error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkAuthUsers = async () => {
    setLoading(true);
    try {
      // 현재 인증된 사용자 정보 확인
      const user = await getCurrentUser();
      const session = await getSession();
      
      setUserInfo(user);
      setSessionInfo(session);
      
      Alert.alert('인증 정보', user ? `사용자: ${user.email}` : '인증되지 않음');
      console.log('👤 사용자 정보:', user);
      console.log('🔑 세션 정보:', session);
    } catch (error: any) {
      Alert.alert('인증 정보 오류', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>MindMirror 디버그</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>연결 상태</Text>
        <Text style={styles.status}>Supabase: {connectionStatus}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>현재 사용자</Text>
        <Text style={styles.info}>
          {userInfo ? `ID: ${userInfo.id}\nEmail: ${userInfo.email}\n인증됨: ${userInfo.email_confirmed_at ? 'Yes' : 'No'}` : '로그인되지 않음'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>테스트 버튼</Text>
        
        <TouchableOpacity 
          style={styles.button}
          onPress={testConnection}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Supabase 연결 테스트</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.button}
          onPress={checkProfiles}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Profiles 테이블 확인</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.button}
          onPress={checkAuthUsers}
          disabled={loading}
        >
          <Text style={styles.buttonText}>인증 정보 새로고침</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text>테스트 중...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E1E5E9',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  status: {
    fontSize: 16,
    color: '#666',
  },
  info: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loading: {
    alignItems: 'center',
    padding: 20,
  },
});
