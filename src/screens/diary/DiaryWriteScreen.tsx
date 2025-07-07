import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useCreateDiary } from '../../hooks/useDiary';
import { analyzeJournal, getAIServiceStatus, isAIAnalysisAvailable } from '../../services/aiService';
import { useAuth } from '../../contexts/AuthContext';
import { formatKoreanDate, getTodayString } from '../../utils/dateUtils';
import useUserValidation, { ValidationResult } from '../../hooks/useUserValidation';
import { useContentValidation, contentValidationUtils } from '../../hooks/useContentValidation';
import { NavigationProp, RouteProp, CommonActions } from '@react-navigation/native';

// 🔐 타입 정의
interface DiaryWriteScreenProps {
  navigation: NavigationProp<any>;
  route: RouteProp<any, any>;
}

export default function DiaryWriteScreen({ navigation, route }: DiaryWriteScreenProps) {
  const { user, signOut } = useAuth();
  const createDiaryMutation = useCreateDiary();
  const date = route.params?.date || getTodayString();
  
  // 🔐 사용자 검증 훅 추가
  const { 
    isValidated, 
    isLoading: isValidating, 
    error: validationError,
    validateUser,
    hasProfile,
    isAuthenticated
  } = useUserValidation();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showValidationError, setShowValidationError] = useState(false);
  
  // 📝 내용 검증 훅 추가
  const contentValidation = useContentValidation(content, 50, 30);

  // 🔧 일기 작성 완료 후 홈으로 이동 (올바른 네비게이션)
  const navigateToHome = () => {
    // 🚀 가장 확실한 방법: CommonActions로 탭 전환
    console.log('홈 화면으로 이동 시도');
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: 'Home',
            state: {
              routes: [{ name: 'HomeMain' }],
            },
          },
        ],
      })
    );
  };

  // 🔐 컴포넌트 마운트 시 사용자 검증
  useEffect(() => {
    if (!isValidating && !isValidated && (validationError || !isAuthenticated || !hasProfile)) {
      setShowValidationError(true);
    } else {
      setShowValidationError(false);
    }
  }, [isValidating, isValidated, validationError, isAuthenticated, hasProfile]);

  // 🔐 사용자 검증 함수
  const checkUserValidation = async (): Promise<ValidationResult> => {
    try {
      const result = await validateUser();
      
      if (!result.success) {
        let userMessage = '';
        switch (result.code) {
          case 'NO_AUTH':
            userMessage = '로그인이 필요합니다. 로그인 화면으로 이동합니다.';
            setTimeout(() => {
              signOut(); // 로그아웃하여 자동으로 Auth 화면으로 이동
            }, 1500);
            break;
          case 'NO_PROFILE':
            userMessage = '사용자 프로필이 없습니다. 다시 로그인해 주세요.';
            break;
          case 'PROFILE_ERROR':
            userMessage = '프로필 정보를 불러올 수 없습니다. 네트워크를 확인해 주세요.';
            break;
          default:
            userMessage = result.error || '사용자 인증에 실패했습니다.';
        }
        
        Alert.alert('일기 저장 불가', userMessage);
        return result;
      }
      
      return result;
    } catch (error: any) {
      Alert.alert('오류', '사용자 검증 중 오류가 발생했습니다.');
      return { success: false, error: error.message };
    }
  };

  // 📝 AI 분석 전 내용 검증 함수
  const validateContentForAIAnalysis = (): { isValid: boolean; message: string } => {
    if (!contentValidation.isValid) {
      return {
        isValid: false,
        message: `AI 분석을 위해서는 최소 ${contentValidation.minLength}자 이상 작성해주세요. (현재: ${contentValidation.charCount}자)`
      };
    }
    return { isValid: true, message: '' };
  };

  // 일기 저장 - 사용자 검증 추가
  const saveDiaryMutation = useCreateDiary();

  const handleSave = async () => {
    // 🔐 1단계: 기본 입력 검증
    if (!title.trim()) {
      Alert.alert('제목 필요', '일기 제목을 입력해주세요.');
      return;
    }
    
    if (!content.trim()) {
      Alert.alert('내용 필요', '일기 내용을 입력해주세요.');
      return;
    }

    if (saveDiaryMutation.isPending) {
      return; // 이미 저장 중이면 중복 실행 방지
    }

    // 🔐 2단계: 사용자 검증 (이중 보안)
    const validationResult = await checkUserValidation();
    if (!validationResult.success) {
      console.error('❌ 사용자 검증 실패:', validationResult);
      return; // 검증 실패 시 저장 중단
    }

    try {
      console.log('🔥 일기 저장 시작 (검증 완료):', { 
        title: title.trim(), 
        date,
        userId: user?.id,
        hasValidProfile: hasProfile 
      });
      
      const diary = await saveDiaryMutation.mutateAsync({
        title: title.trim(),
        content: content.trim(),
        entry_date: date,
      });

      console.log('✅ 일기 저장 완료:', diary?.id);

      // 📝 내용 검증 후 AI 분석 선택 다이얼로그 표시
      const aiAvailable = isAIAnalysisAvailable();
      const contentValidationResult = validateContentForAIAnalysis();
      
      if (!contentValidationResult.isValid) {
        // 📝 내용이 부족한 경우
        Alert.alert(
          '✅ 일기 저장 완료!',
          `일기가 저장되었습니다!\n\n💡 ${contentValidationResult.message}`,
          [
            {
              text: '확인',
              onPress: () => navigateToHome(),
            },
          ]
        );
      } else {
        // 📝 내용이 충분한 경우 AI 분석 제안
        Alert.alert(
          '✅ 일기 저장 완료!',
          aiAvailable 
            ? '작성하신 일기를 AI가 분석하여 감정과 격려 메시지를 제공해드릴까요?'
            : '일기가 저장되었습니다! 기본 분석을 통해 감정을 확인해보시겠어요?',
          [
            {
              text: '나중에 하기',
              onPress: () => navigateToHome(),
              style: 'cancel',
            },
            {
              text: aiAvailable ? '🤖 AI 분석 시작' : '📊 기본 분석 시작',
              onPress: () => handleAIAnalysis(diary),
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('❌ 일기 저장 실패:', error);
      
      // 🔐 서버 사이드 검증 오류 특별 처리
      if (error.message?.includes('프로필을 찾을 수 없습니다')) {
        Alert.alert(
          '프로필 설정 필요', 
          '프로필 설정이 완료되지 않았습니다. 로그인을 다시 시도해주세요.',
          [
            {
              text: '취소',
              style: 'cancel'
            },
            {
              text: '로그인 화면으로',
              onPress: () => signOut()
            }
          ]
        );
      } else if (error.message?.includes('프로필 확인 실패')) {
        Alert.alert(
          '연결 오류', 
          '네트워크 연결을 확인하고 다시 시도해주세요.',
          [
            {
              text: '다시 시도',
              onPress: () => handleSave()
            },
            {
              text: '나중에 하기',
              style: 'cancel'
            }
          ]
        );
      } else if (error.message?.includes('foreign key') || error.message?.includes('user_id')) {
        Alert.alert(
          '프로필 오류', 
          '사용자 프로필에 문제가 있습니다. 다시 로그인해 주세요.',
          [
            {
              text: '로그인 화면으로',
              onPress: () => signOut()
            }
          ]
        );
      } else if (error.message?.includes('네트워크') || error.message?.includes('network')) {
        Alert.alert(
          '연결 오류', 
          '네트워크 연결을 확인하고 다시 시도해주세요.',
          [
            {
              text: '다시 시도',
              onPress: () => handleSave()
            },
            {
              text: '나중에 하기',
              style: 'cancel'
            }
          ]
        );
      } else {
        Alert.alert(
          '저장 실패', 
          error.message || '일기 저장 중 오류가 발생했습니다.',
          [
            {
              text: '다시 시도',
              onPress: () => handleSave()
            },
            {
              text: '확인',
              style: 'cancel'
            }
          ]
        );
      }
    }
  };

  const handleAIAnalysis = async (diary: any) => {
    // 📝 AI 분석 전 최종 내용 검증
    const contentValidationResult = validateContentForAIAnalysis();
    if (!contentValidationResult.isValid) {
      Alert.alert(
        'AI 분석 불가',
        contentValidationResult.message,
        [{ text: '확인', onPress: () => navigateToHome() }]
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      console.log('🤖 AI 분석 시작:', { 
        diaryId: diary?.id, 
        contentLength: content.length,
        aiStatus: getAIServiceStatus(),
        isAvailable: isAIAnalysisAvailable(),
        contentValidation: contentValidationResult
      });
      
      const analysis = await analyzeJournal(content);
      
      console.log('✅ AI 분석 완료:', analysis);
      
      // 분석 결과 전용 화면으로 이동 (팝업 대신)
      navigation.navigate('AIAnalysisResult', {
        analysisResult: analysis,
        diaryTitle: title.trim(),
        diaryId: diary?.id,
      });
    } catch (error: any) {
      console.error('❌ AI 분석 실패:', error);
      Alert.alert(
        'AI 분석 실패', 
        '분석 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.',
        [
          {
            text: '확인',
            onPress: () => navigateToHome(),
          },
        ]
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCancel = () => {
    if (title.trim() || content.trim()) {
      Alert.alert(
        '작성 취소',
        '작성 중인 내용이 사라집니다. 계속하시겠습니까?',
        [
          { text: '계속 작성', style: 'cancel' },
          { text: '취소', onPress: () => navigation.goBack() },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  // 🔐 검증 오류 상태 표시
  if (showValidationError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>⚠️ 사용자 인증 필요</Text>
        <Text style={styles.errorMessage}>
          {validationError || '일기를 작성하려면 로그인이 필요합니다.'}
        </Text>
        <TouchableOpacity 
          style={styles.errorButton}
          onPress={() => signOut()}
        >
          <Text style={styles.errorButtonText}>로그인하기</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => validateUser()}
        >
          <Text style={styles.retryButtonText}>다시 시도</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 🔐 검증 중 로딩 표시
  if (isValidating) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>사용자 인증 확인 중...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel}>
          <Text style={styles.cancelButton}>취소</Text>
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>일기 작성</Text>
          <Text style={styles.headerDate}>
            {formatKoreanDate(date)}
          </Text>
        </View>
        
        <TouchableOpacity 
          onPress={handleSave}
          disabled={saveDiaryMutation.isPending || isAnalyzing || !isValidated}
        >
          <Text style={[
            styles.saveButton,
            (saveDiaryMutation.isPending || isAnalyzing || !isValidated) && styles.disabledButton
          ]}>
            {saveDiaryMutation.isPending ? '저장 중...' : '저장'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
        {/* 🔐 검증 상태 표시 */}
        {!isValidated && (
          <View style={styles.warningSection}>
            <Text style={styles.warningText}>
              ⚠️ 사용자 인증을 확인하고 있습니다...
            </Text>
          </View>
        )}

        {/* 제목 입력 */}
        <View style={styles.titleSection}>
          <TextInput
            style={styles.titleInput}
            placeholder="제목을 입력하세요"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            returnKeyType="next"
            blurOnSubmit={false}
            editable={isValidated}
          />
          <Text style={styles.characterCount}>
            {title.length}/100
          </Text>
        </View>

        {/* 내용 입력 */}
        <View style={styles.contentSection}>
          <TextInput
            style={styles.contentInput}
            placeholder="오늘 하루는 어떠셨나요? 자유롭게 마음을 표현해보세요..."
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            maxLength={5000}
            editable={isValidated}
          />
          
          {/* 📝 개선된 글자 수 및 검증 상태 표시 */}
          <View style={styles.validationContainer}>
            <Text style={[
              styles.characterCount,
              contentValidation.validationStatus === 'valid' && styles.validCount,
              contentValidation.validationStatus === 'warning' && styles.warningCount,
              contentValidation.validationStatus === 'invalid' && styles.invalidCount,
            ]}>
              {contentValidationUtils.formatCharCount(contentValidation.charCount, contentValidation.minLength)}
            </Text>
            
            {/* 📝 검증 상태 메시지 */}
            <Text style={[
              styles.validationMessage,
              contentValidation.validationStatus === 'valid' && styles.validMessage,
              contentValidation.validationStatus === 'warning' && styles.warningMessage,
              contentValidation.validationStatus === 'invalid' && styles.invalidMessage,
            ]}>
              {contentValidation.validationMessage}
            </Text>
            
            {/* 📝 진행률 바 */}
            <View style={styles.progressContainer}>
              <View style={[
                styles.progressBar,
                { width: `${contentValidationUtils.calculateProgress(contentValidation.charCount, contentValidation.minLength)}%` },
                contentValidation.validationStatus === 'valid' && styles.validProgress,
                contentValidation.validationStatus === 'warning' && styles.warningProgress,
                contentValidation.validationStatus === 'invalid' && styles.invalidProgress,
              ]} />
            </View>
          </View>
        </View>

        {/* 도움말 */}
        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>💡 일기 작성 팁</Text>
          <Text style={styles.helpText}>
            • 솔직한 감정을 표현해보세요{'\n'}
            • 오늘 있었던 구체적인 사건들을 기록해보세요{'\n'}
            • 느꼈던 감정의 변화를 자세히 써보세요{'\n'}
            • {contentValidation.isValid 
                ? '🎉 AI 분석이 가능한 충분한 내용입니다!' 
                : `🤖 AI 분석을 받으려면 ${contentValidation.remainingChars}자 더 써보세요`}
          </Text>
        </View>

        {/* 📝 빈 일기에 대한 격려 메시지 */}
        {!content.trim() && (
          <View style={styles.encouragementSection}>
            <Text style={styles.encouragementText}>
              ✨ 첫 줄부터 시작해보세요! 작은 생각이라도 괜찮아요.
            </Text>
          </View>
        )}

        {/* AI 분석 상태 */}
        {isAnalyzing && (
          <View style={styles.analyzingSection}>
            <Text style={styles.analyzingText}>
              🤖 AI가 당신의 마음을 분석하고 있어요...
            </Text>
          </View>
        )}

        {/* 저장 버튼 (하단) */}
        <TouchableOpacity 
          style={[
            styles.bottomSaveButton,
            (saveDiaryMutation.isPending || isAnalyzing || !isValidated) && styles.disabledBottomButton
          ]}
          onPress={handleSave}
          disabled={saveDiaryMutation.isPending || isAnalyzing || !isValidated}
        >
          <Text style={styles.bottomSaveButtonText}>
            {saveDiaryMutation.isPending ? '저장하는 중...' : 
             !isValidated ? '사용자 인증 중...' : '일기 저장하기'}
          </Text>
          
          {/* 📝 내용 검증 상태 추가 안내 */}
          {isValidated && !contentValidation.isValid && content.trim() && (
            <Text style={styles.saveButtonSubtext}>
              💡 AI 분석: {contentValidation.remainingChars > 0 
                ? `${contentValidation.remainingChars}자 더 필요` 
                : '준비 완료!'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
  },
  cancelButton: {
    fontSize: 16,
    color: '#666',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  headerDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  saveButton: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  disabledButton: {
    color: '#999',
  },
  content: {
    flex: 1,
  },
  titleSection: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
  },
  titleInput: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    paddingVertical: 10,
  },
  contentSection: {
    backgroundColor: 'white',
    padding: 20,
    minHeight: 300,
  },
  contentInput: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    minHeight: 250,
  },
  characterCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 10,
  },
  helpSection: {
    backgroundColor: '#F0F7FF',
    margin: 20,
    padding: 15,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  helpText: {
    fontSize: 13,
    color: '#555',
    lineHeight: 18,
  },
  analyzingSection: {
    backgroundColor: '#FFF3E0',
    margin: 20,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  analyzingText: {
    fontSize: 14,
    color: '#FF9800',
    textAlign: 'center',
  },
  bottomSaveButton: {
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    marginVertical: 20,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  disabledBottomButton: {
    backgroundColor: '#999',
  },
  bottomSaveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  encouragementSection: {
    backgroundColor: '#F0F9FF',
    margin: 20,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#0EA5E9',
  },
  encouragementText: {
    fontSize: 14,
    color: '#0369A1',
    textAlign: 'center',
    fontWeight: '500',
  },
  // 🔐 새로운 스타일들
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8F9FA',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  errorButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  errorButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  warningSection: {
    backgroundColor: '#FFF3E0',
    margin: 20,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 14,
    color: '#FF9800',
    textAlign: 'center',
  },
  
  // 📝 내용 검증 관련 스타일들
  validationContainer: {
    marginTop: 10,
  },
  
  // 글자 수 카운터 상태별 스타일
  validCount: {
    color: '#34C759', // 녹색
    fontWeight: '600',
  },
  warningCount: {
    color: '#FF9500', // 주황색
    fontWeight: '600',
  },
  invalidCount: {
    color: '#FF3B30', // 빨간색
    fontWeight: '600',
  },
  
  // 검증 메시지 스타일
  validationMessage: {
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
    fontWeight: '500',
  },
  validMessage: {
    color: '#34C759', // 녹색
  },
  warningMessage: {
    color: '#FF9500', // 주황색
  },
  invalidMessage: {
    color: '#FF3B30', // 빨간색
  },
  
  // 진행률 바 컨테이너
  progressContainer: {
    height: 3,
    backgroundColor: '#E5E5EA',
    borderRadius: 1.5,
    marginTop: 8,
    overflow: 'hidden',
  },
  
  // 진행률 바
  progressBar: {
    height: '100%',
    borderRadius: 1.5,
  },
  validProgress: {
    backgroundColor: '#34C759', // 녹색
  },
  warningProgress: {
    backgroundColor: '#FF9500', // 주황색
  },
  invalidProgress: {
    backgroundColor: '#FF3B30', // 빨간색
  },
}); 