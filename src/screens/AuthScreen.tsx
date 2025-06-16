// MindMirror - 인증 화면
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function AuthScreen() {
  const handleLogin = () => {
    // 임시로 로그인 로직 (나중에 실제 Supabase 인증으로 교체)
    console.log('로그인 버튼 클릭됨');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MindMirror</Text>
      <Text style={styles.subtitle}>AI 기반 감정 성찰 일기</Text>
      
      <View style={styles.authContainer}>
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Google로 로그인</Text>
        </TouchableOpacity>
        
        <Text style={styles.description}>
          웹 MVP의 Supabase + Google OAuth 인증이
          {'\n'}이곳에 추가될 예정입니다.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 40,
  },
  authContainer: {
    width: '100%',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#4285f4',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 30,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
  },
});
