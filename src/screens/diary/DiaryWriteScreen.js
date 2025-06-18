import React, { useState } from 'react';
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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDiary } from '../../services/diary';
import { analyzeJournal, getAIServiceStatus, isAIAnalysisAvailable } from '../../services/aiService';
import { useAuth } from '../../contexts/AuthContext';
import { formatKoreanDate, getTodayString } from '../../utils/dateUtils';

export default function DiaryWriteScreen({ navigation, route }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const date = route.params?.date || getTodayString();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // 안전한 뒤로가기 함수
  const safeGoBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      // 뒤로 갈 화면이 없으면 홈으로 이동
      navigation.navigate('MainTabs', { screen: 'Home' });
    }
  };

  // 일기 저장 mutation - AI 분석 선택을 위해 onSuccess에서 바로 뒤로가기 하지 않음
  const saveDiaryMutation = useMutation({
    mutationFn: createDiary,
    onSuccess: () => {
      // 일기 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['diaries'] });
      // AI 분석 선택을 위해 여기서는 뒤로가기 하지 않음
    },
    onError: (error) => {
      Alert.alert('저장 실패', error.message);
    },
    retry: false, // 재시도 방지
  });

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('오류', '제목과 내용을 모두 입력해주세요.');
      return;
    }

    if (saveDiaryMutation.isPending) {
      return; // 이미 저장 중이면 중복 실행 방지
    }

    try {
      console.log('🔥 일기 저장 시작:', { title: title.trim(), date });
      
      const diary = await saveDiaryMutation.mutateAsync({
        title: title.trim(),
        content: content.trim(),
        entry_date: date,
      });

      console.log('✅ 일기 저장 완료:', diary?.id);

      // AI 분석 선택 다이얼로그 표시 (플랫폼별 메시지)
      const platform = typeof window !== 'undefined' ? '웹' : '모바일';
      const aiAvailable = isAIAnalysisAvailable();
      
      Alert.alert(
        '✅ 일기 저장 완료!',
        aiAvailable 
          ? `작성하신 일기를 AI가 분석하여 감정과 격려 메시지를 제공해드릴까요?\n\n📱 플랫폼: ${platform}`
          : `일기가 저장되었습니다!\n\n⚠️ AI 분석 기능은 현재 ${platform}에서 제한적으로 작동합니다. 키워드 기반 기본 분석을 제공합니다.`,
        [
          {
            text: '나중에 하기',
            onPress: () => safeGoBack(),
            style: 'cancel',
          },
          {
            text: aiAvailable ? '🤖 AI 분석 시작' : '📊 기본 분석 시작',
            onPress: () => handleAIAnalysis(diary),
          },
        ]
      );
    } catch (error) {
      console.error('❌ 일기 저장 실패:', error);
      Alert.alert('저장 실패', error.message || '일기 저장 중 오류가 발생했습니다.');
    }
  };

  const handleAIAnalysis = async (diary) => {
    setIsAnalyzing(true);
    try {
      console.log('🤖 AI 분석 시작:', { 
        diaryId: diary?.id, 
        contentLength: content.length,
        aiStatus: getAIServiceStatus(),
        isAvailable: isAIAnalysisAvailable()
      });
      
      const analysis = await analyzeJournal(content);
      
      console.log('✅ AI 분석 완료:', analysis);
      
      const analysisType = isAIAnalysisAvailable() ? 'AI' : '키워드 기반';
      
      Alert.alert(
        `🎯 ${analysisType} 분석 완료!`,
        `📊 감정 분석: ${analysis.emotions.map(e => e.name).join(', ')}\n\n💬 격려 메시지:\n${analysis.encouragement}${!isAIAnalysisAvailable() ? '\n\n💡 더 정확한 AI 분석을 위해서는 OpenAI API 키가 필요합니다.' : ''}`,
        [
          {
            text: '감사합니다! 😊',
            onPress: () => safeGoBack(),
          },
        ]
      );
    } catch (error) {
      console.error('❌ AI 분석 실패:', error);
      Alert.alert(
        'AI 분석 실패', 
        '분석 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.',
        [
          {
            text: '확인',
            onPress: () => safeGoBack(),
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
          disabled={saveDiaryMutation.isPending || isAnalyzing}
        >
          <Text style={[
            styles.saveButton,
            (saveDiaryMutation.isPending || isAnalyzing) && styles.disabledButton
          ]}>
            {saveDiaryMutation.isPending ? '저장 중...' : '저장'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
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
          />
          <Text style={styles.characterCount}>
            {content.length}/5000
          </Text>
        </View>

        {/* 도움말 */}
        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>💡 일기 작성 팁</Text>
          <Text style={styles.helpText}>
            • 솔직한 감정을 표현해보세요{'\n'}
            • 오늘 있었던 구체적인 사건들을 기록해보세요{'\n'}
            • 느꼈던 감정의 변화를 자세히 써보세요{'\n'}
            • AI가 더 정확한 분석을 도와드릴 수 있어요
          </Text>
        </View>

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
            (saveDiaryMutation.isPending || isAnalyzing) && styles.disabledBottomButton
          ]}
          onPress={handleSave}
          disabled={saveDiaryMutation.isPending || isAnalyzing}
        >
          <Text style={styles.bottomSaveButtonText}>
            {saveDiaryMutation.isPending ? '저장하는 중...' : '일기 저장하기'}
          </Text>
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
});
