// MindMirror - AI 분석 결과 화면
// 웹 MVP의 AIAnalysis 컴포넌트를 React Native용으로 이식

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp, CommonActions } from '@react-navigation/native';
import { HomeStackParamList } from '../../types/navigation';

type AIAnalysisScreenNavigationProp = StackNavigationProp<HomeStackParamList, 'AIAnalysisResult'>;
type AIAnalysisScreenRouteProp = RouteProp<HomeStackParamList, 'AIAnalysisResult'>;

interface Props {
  navigation: AIAnalysisScreenNavigationProp;
  route: AIAnalysisScreenRouteProp;
}

// 웹 MVP와 동일한 분석 결과 인터페이스
export interface AIAnalysisResult {
  emotions: Array<{
    name: string;
    description: string;
  }>;
  summary: string;
  reflection: string;
  reflectionQuestions?: string[];
  encouragement: string;
  mood_score?: number;
}

export default function AIAnalysisResultScreen({ navigation, route }: Props) {
  const { analysisResult, diaryTitle } = route.params;
  const [showReflectionQuestions, setShowReflectionQuestions] = useState(false);

  // 🔧 AI 분석 완료 후 홈 화면으로 이동 (올바른 네비게이션)
  const handleComplete = () => {
    // 🚀 수정: CommonActions로 확실한 홈 탭 이동
    console.log('일기 목록(홈)으로 이동 시도');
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

  if (!analysisResult) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={handleComplete}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>분석 결과</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>분석 결과를 불러올 수 없습니다.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderEmotionTags = () => {
    return analysisResult.emotions.map((emotion, index) => (
      <View key={index} style={styles.emotionTag}>
        <Text style={styles.emotionName}>{emotion.name}</Text>
        <Text style={styles.emotionDescription}>{emotion.description}</Text>
      </View>
    ));
  };

  const renderMoodScore = () => {
    if (!analysisResult.mood_score) return null;
    
    const score = analysisResult.mood_score;
    const moodEmoji = ['😢', '😔', '😐', '😊', '😄'][score - 1] || '😐';
    const moodText = ['매우 부정적', '부정적', '중립적', '긍정적', '매우 긍정적'][score - 1] || '중립적';
    
    return (
      <View style={styles.moodScoreContainer}>
        <Text style={styles.sectionTitle}>감정 점수</Text>
        <View style={styles.moodScoreContent}>
          <Text style={styles.moodEmoji}>{moodEmoji}</Text>
          <Text style={styles.moodText}>{moodText}</Text>
          <Text style={styles.moodScore}>{score}/5</Text>
        </View>
      </View>
    );
  };

  const renderReflectionQuestions = () => {
    if (!analysisResult.reflectionQuestions || analysisResult.reflectionQuestions.length === 0) {
      return null;
    }

    return (
      <View style={styles.reflectionContainer}>
        <TouchableOpacity 
          style={styles.reflectionToggle}
          onPress={() => setShowReflectionQuestions(!showReflectionQuestions)}
        >
          <Text style={styles.reflectionToggleText}>
            💭 성찰 질문 {showReflectionQuestions ? '숨기기' : '보기'}
          </Text>
          <Ionicons 
            name={showReflectionQuestions ? "chevron-up" : "chevron-down"} 
            size={20} 
            color="#666" 
          />
        </TouchableOpacity>
        
        {showReflectionQuestions && (
          <View style={styles.reflectionQuestions}>
            {analysisResult.reflectionQuestions.map((question, index) => (
              <View key={index} style={styles.questionItem}>
                <Text style={styles.questionText}>• {question}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={handleComplete}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>AI 분석 결과</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* 일기 제목 */}
        {diaryTitle && (
          <View style={styles.diaryTitleContainer}>
            <Text style={styles.diaryTitle}>"{diaryTitle}"</Text>
          </View>
        )}

        {/* 감정 점수 */}
        {renderMoodScore()}

        {/* 감정 태그들 */}
        <View style={styles.emotionsContainer}>
          <Text style={styles.sectionTitle}>감지된 감정</Text>
          <View style={styles.emotionTags}>
            {renderEmotionTags()}
          </View>
        </View>

        {/* AI 요약 */}
        <View style={styles.summaryContainer}>
          <Text style={styles.sectionTitle}>AI 요약</Text>
          <Text style={styles.summaryText}>{analysisResult.summary}</Text>
        </View>

        {/* 성찰 메시지 */}
        <View style={styles.reflectionMessageContainer}>
          <Text style={styles.sectionTitle}>성찰 메시지</Text>
          <Text style={styles.reflectionText}>{analysisResult.reflection}</Text>
        </View>

        {/* 성찰 질문 */}
        {renderReflectionQuestions()}

        {/* 격려 메시지 */}
        <View style={styles.encouragementContainer}>
          <Text style={styles.sectionTitle}>💪 격려의 말</Text>
          <Text style={styles.encouragementText}>{analysisResult.encouragement}</Text>
        </View>
      </ScrollView>

      {/* 하단 액션 버튼 */}
      <View style={styles.bottomActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleComplete}
        >
          <Text style={styles.actionButtonText}>일기 목록으로</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  diaryTitleContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  diaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  moodScoreContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  moodScoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  moodEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  moodText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginRight: 8,
  },
  moodScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  emotionsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  emotionTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emotionTag: {
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  emotionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 2,
  },
  emotionDescription: {
    fontSize: 12,
    color: '#666',
  },
  summaryContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  summaryText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  reflectionMessageContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  reflectionText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
    fontStyle: 'italic',
  },
  reflectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  reflectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reflectionToggleText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#007AFF',
  },
  reflectionQuestions: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  questionItem: {
    marginBottom: 8,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  encouragementContainer: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginBottom: 24,
  },
  encouragementText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
    fontWeight: '500',
  },
  bottomActions: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  actionButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
