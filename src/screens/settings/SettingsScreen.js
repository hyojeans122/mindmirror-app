import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Alert } from '../../utils/alert';
import { useNavigation } from '@react-navigation/native';

export default function SettingsScreen() {
  const { user, profile, signOut } = useAuth();
  const navigation = useNavigation();

  const navigateToDebug = () => {
    try {
      // 같은 탭 레벨에서 Debug 탭으로 이동
      navigation.navigate('Debug');
    } catch (error) {
      console.error('네비게이션 오류:', error);
      Alert.alert('오류', '디버그 화면으로 이동 중 오류가 발생했습니다.');
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      '로그아웃',
      '정말 로그아웃하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        { 
          text: '로그아웃', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              Alert.alert('오류', '로그아웃 중 문제가 발생했습니다.');
            }
          }
        },
      ]
    );
  };

  const showComingSoon = (feature) => {
    Alert.alert('곧 출시', `${feature} 기능은 곧 추가될 예정입니다!`);
  };

  // 개인정보처리방침 링크 열기
  const openPrivacyPolicy = async () => {
    const url = 'https://zinleedot.github.io/mindmirror-privacy/';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('오류', '링크를 열 수 없습니다.');
      }
    } catch (error) {
      console.error('링크 열기 오류:', error);
      Alert.alert('오류', '개인정보처리방침을 열 수 없습니다.');
    }
  };

  // 이용약관 링크 열기
  const openTermsOfService = async () => {
    const url = 'https://zinleedot.github.io/mindmirror-terms/';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('오류', '링크를 열 수 없습니다.');
      }
    } catch (error) {
      console.error('링크 열기 오류:', error);
      Alert.alert('오류', '이용약관을 열 수 없습니다.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>설정</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* 프로필 섹션 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>프로필</Text>
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {(profile?.full_name || user?.email || '사용자')[0].toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {profile?.full_name || '사용자'}
              </Text>
              <Text style={styles.profileEmail}>
                {user?.email}
              </Text>
            </View>
          </View>
        </View>

        {/* 앱 설정 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>앱 설정</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => showComingSoon('알림 설정')}
          >
            <Text style={styles.settingLabel}>알림 설정</Text>
            <Text style={styles.settingValue}>곧 출시 →</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => showComingSoon('테마 설정')}
          >
            <Text style={styles.settingLabel}>테마 설정</Text>
            <Text style={styles.settingValue}>라이트 모드 →</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => showComingSoon('백업 및 동기화')}
          >
            <Text style={styles.settingLabel}>백업 및 동기화</Text>
            <Text style={styles.settingValue}>설정 →</Text>
          </TouchableOpacity>
        </View>

        {/* 계정 관리 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>계정 관리</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => showComingSoon('프로필 수정')}
          >
            <Text style={styles.settingLabel}>프로필 수정</Text>
            <Text style={styles.settingValue}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => showComingSoon('비밀번호 변경')}
          >
            <Text style={styles.settingLabel}>비밀번호 변경</Text>
            <Text style={styles.settingValue}>→</Text>
          </TouchableOpacity>
        </View>

        {/* 정보 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>정보</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => Alert.alert('앱 정보', 'MindMirror v1.0.0\n마음을 기록하고 성찰하는 공간')}
          >
            <Text style={styles.settingLabel}>앱 정보</Text>
            <Text style={styles.settingValue}>v1.0.0</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={openTermsOfService}
          >
            <Text style={styles.settingLabel}>이용약관</Text>
            <Text style={styles.settingValue}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={openPrivacyPolicy}
          >
            <Text style={styles.settingLabel}>개인정보처리방침</Text>
            <Text style={styles.settingValue}>→</Text>
          </TouchableOpacity>
        </View>

        {/* 개발자 메뉴 (개발 환경에서만 표시) */}
        {__DEV__ && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>개발자 메뉴</Text>
            
            <TouchableOpacity 
              style={[styles.settingItem, styles.debugItem]}
              onPress={() => {
                // 디버그 기능을 바로 여기서 실행
                console.log('=== 디버그 정보 ===');
                console.log('플랫폼:', typeof window !== 'undefined' ? 'Web' : 'Mobile');
                console.log('사용자:', user?.email);
                console.log('OpenAI Key:', process.env.EXPO_PUBLIC_OPENAI_API_KEY ? '설정됨' : '없음');
                Alert.alert('디버그 정보', `사용자: ${user?.email}\n플랫폼: ${typeof window !== 'undefined' ? 'Web' : 'Mobile'}\nOpenAI: ${process.env.EXPO_PUBLIC_OPENAI_API_KEY ? '설정됨' : '없음'}`);
              }}
            >
              <Text style={[styles.settingLabel, styles.debugLabel]}>🔍 디버그 모드</Text>
              <Text style={styles.settingValue}>→</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 로그아웃 버튼 */}
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.logoutButton}
            onPress={handleSignOut}
          >
            <Text style={styles.logoutButtonText}>로그아웃</Text>
          </TouchableOpacity>
        </View>

        {/* 개발 정보 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            MindMirror • 마음을 기록하는 앱{'\n'}
            당신의 감정 여행을 함께합니다
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
  },
  section: {
    marginTop: 20,
    backgroundColor: 'white',
    paddingVertical: 5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#F8F9FA',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  settingValue: {
    fontSize: 14,
    color: '#666',
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 30,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
  },
  debugItem: {
    backgroundColor: '#FFF3CD',
  },
  debugLabel: {
    color: '#856404',
    fontWeight: '600',
  },
});
