// Apple Sign-In 기능 테스트용 스크립트
// 사용법: 로그인 화면에서 임시로 이 버튼을 추가하여 테스트

import React from 'react';
import { View, TouchableOpacity, Text, Alert } from 'react-native';
import { isAppleSignInAvailable, signInWithApple } from '../../services/auth';
import * as AppleAuthentication from 'expo-apple-authentication';

const AppleSignInTest = () => {
  const testAppleSignInAvailability = async () => {
    try {
      const available = await isAppleSignInAvailable();
      const appleAuthAvailable = await AppleAuthentication.isAvailableAsync();
      
      Alert.alert(
        'Apple Sign-In 상태',
        `함수 체크: ${available ? '사용 가능' : '사용 불가'}\n` +
        `네이티브 체크: ${appleAuthAvailable ? '사용 가능' : '사용 불가'}`
      );
    } catch (error) {
      Alert.alert('테스트 실패', JSON.stringify(error));
    }
  };

  const testAppleSignIn = async () => {
    try {
      const result = await signInWithApple();
      Alert.alert(
        'Apple Sign-In 테스트 성공',
        `사용자: ${result.user?.email}\n세션: ${result.session ? '있음' : '없음'}`
      );
    } catch (error: any) {
      Alert.alert(
        'Apple Sign-In 테스트 실패',
        `에러: ${error.message}\n상태: ${error.status}`
      );
    }
  };

  return (
    <View style={{ padding: 20, backgroundColor: '#f0f0f0', margin: 20, borderRadius: 10 }}>
      <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>
        🧪 Apple Sign-In 테스트
      </Text>
      
      <TouchableOpacity
        onPress={testAppleSignInAvailability}
        style={{
          backgroundColor: '#FF9500',
          padding: 10,
          borderRadius: 5,
          marginBottom: 10,
        }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>
          사용 가능 여부 테스트
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={testAppleSignIn}
        style={{
          backgroundColor: '#000',
          padding: 10,
          borderRadius: 5,
        }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>
          Apple Sign-In 실행 테스트
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default AppleSignInTest;