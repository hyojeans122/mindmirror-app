import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { formatKoreanDate, formatTime } from '../../utils/dateUtils';
import { useDeleteDiary } from '../../hooks/useDiary';
import { getAIAnalysisByDiaryId } from '../../services/aiAnalysisService';
import { analyzeJournal } from '../../services/aiService';
import { useAuth } from '../../contexts/AuthContext';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { HomeStackParamList, Diary } from '../../types/navigation';

type DiaryDetailScreenNavigationProp = StackNavigationProp<HomeStackParamList, 'DiaryDetail'>;
type DiaryDetailScreenRouteProp = RouteProp<HomeStackParamList, 'DiaryDetail'>;

interface Props {
  navigation: DiaryDetailScreenNavigationProp;
  route: DiaryDetailScreenRouteProp;
}

export default function DiaryDetailScreen({ route, navigation }: Props) {
  const { diary } = route.params;
  const { user } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // React Query 훅 사용
  const deleteDiaryMutation = useDeleteDiary();

  // AI 분석 실행
  const handleAnalyze = async () => {
    if (diary.content.length < 50) {
      Alert.alert(
        '내용이 너무 짧습니다',
        'AI 분석을 위해 최소 50자 이상 작성해주세요.'
      );
      return;
    }

    if (!user) {
      Alert.alert('로그인이 필요합니다', 'AI 분석을 위해 다시 로그인해주세요.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeJournal(diary.content, diary.id, user.id);
      
      // 분석 결과 전용 화면으로 이동
      navigation.navigate('AIAnalysisResult', {
        analysisResult: result,
        diaryTitle: diary.title,
        diaryId: diary.id,
      });
    } catch (error) {
      console.error('AI 분석 오류:', error);
      Alert.alert('AI 분석 실패', '다시 시도해주세요.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // AI 분석 결과 조회
  const handleViewAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const savedAnalysisData = await getAIAnalysisByDiaryId(diary.id);
      if (savedAnalysisData) {
        // 저장된 분석 결과 화면으로 이동
        navigation.navigate('AIAnalysisResult', {
          analysisResult: savedAnalysisData.result,
          diaryTitle: diary.title,
          diaryId: diary.id,
        });
      } else {
        Alert.alert('분석 결과를 찾을 수 없습니다', '저장된 AI 분석 결과가 없습니다.');
      }
    } catch (error) {
      console.error('저장된 AI 분석 조회 오류:', error);
      Alert.alert('분석 결과 조회 실패', '저장된 분석 결과를 불러올 수 없습니다.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 일기 삭제 처리 - 공식 문서 방법 + 수동 리페치 대안
  const handleDeleteDiary = () => {
    deleteDiaryMutation.mutate(diary.id, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        
        // 방법 1: 공식 권장 Cache Invalidation (자동)
        // React Query가 자동으로 캐시를 무효화하여 목록이 업데이트됩니다
        
        Alert.alert('완료', '일기가 삭제되었습니다.', [
          {
            text: '확인',
            onPress: () => {
              navigation.goBack();
            },
          },
        ]);
      },
      onError: (error) => {
        console.error('일기 삭제 오류:', error);
        setShowDeleteConfirm(false);
        Alert.alert('오류', '일기 삭제에 실패했습니다. 다시 시도해주세요.');
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.headerTitle}>
          <Text style={styles.title} numberOfLines={1}>
            {diary.title}
          </Text>
          <View style={styles.headerInfo}>
            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={14} color="#666" />
              <Text style={styles.infoText}>
                {formatKoreanDate(diary.entry_date)}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={14} color="#666" />
              <Text style={styles.infoText}>
                {formatTime(diary.created_at)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.headerActions}>
          {/* AI 분석 버튼 */}
          {diary.is_analyzed ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.analysisButton]}
              onPress={handleViewAnalysis}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <>
                  <Text style={styles.analysisButtonText}>AI 분석</Text>
                  <Ionicons name="chevron-forward" size={14} color="#007AFF" />
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.analysisButton]}
              onPress={handleAnalyze}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={styles.analysisButtonText}>AI 분석하기</Text>
              )}
            </TouchableOpacity>
          )}

          {/* 메뉴 버튼 */}
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setShowMenu(true)}
          >
            <Ionicons name="ellipsis-vertical" size={20} color="#666" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 본문 내용 */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.contentContainer}>
          <Text style={styles.diaryContent}>{diary.content}</Text>
        </View>
      </ScrollView>

      {/* 메뉴 모달 */}
      <Modal
        visible={showMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMenu(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setShowMenu(false)}
        >
          <View style={styles.menuModal}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowMenu(false);
                setShowDeleteConfirm(true);
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
              <Text style={styles.menuItemTextDelete}>삭제</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 삭제 확인 모달 */}
      <Modal
        visible={showDeleteConfirm}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModal}>
            <View style={styles.deleteHeader}>
              <View style={styles.deleteIconContainer}>
                <Ionicons name="trash" size={24} color="#FF3B30" />
              </View>
              <Text style={styles.deleteTitle}>일기 삭제</Text>
            </View>

            <View style={styles.deleteContent}>
              <Text style={styles.deleteMessage}>
                <Text style={styles.deleteDiaryTitle}>"{diary.title}"</Text> 일기를 정말 삭제하시겠습니까?
              </Text>
              <Text style={styles.deleteWarning}>
                삭제된 일기는 복구할 수 없습니다.
              </Text>
            </View>

            <View style={styles.deleteActions}>
              <TouchableOpacity
                style={[styles.deleteActionButton, styles.cancelButton]}
                onPress={() => setShowDeleteConfirm(false)}
                disabled={deleteDiaryMutation.isPending}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteActionButton, styles.confirmButton]}
                onPress={handleDeleteDiary}
                disabled={deleteDiaryMutation.isPending}
              >
                {deleteDiaryMutation.isPending ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.confirmButtonText}>삭제</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 4,
  },
  headerInfo: {
    flexDirection: 'row',
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#666',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  analysisButton: {
    borderWidth: 1,
    borderColor: '#007AFF',
    backgroundColor: 'white',
  },
  analysisButtonText: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  menuButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  diaryContent: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
    textAlign: 'left',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuModal: {
    backgroundColor: 'white',
    borderRadius: 12,
    minWidth: 120,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  menuItemTextDelete: {
    fontSize: 14,
    color: '#FF3B30',
  },
  deleteModal: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginHorizontal: 20,
    padding: 24,
    maxWidth: 400,
    width: '100%',
  },
  deleteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  deleteIconContainer: {
    width: 32,
    height: 32,
    backgroundColor: '#FFEBEE',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  deleteContent: {
    marginBottom: 24,
  },
  deleteMessage: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  deleteDiaryTitle: {
    fontWeight: 'bold',
  },
  deleteWarning: {
    fontSize: 12,
    color: '#666',
  },
  deleteActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  deleteActionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F8F9FA',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '500',
  },
  confirmButton: {
    backgroundColor: '#FF3B30',
  },
  confirmButtonText: {
    color: 'white',
    fontWeight: '500',
  },
  analysisContainer: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  analysisHeader: {
    backgroundColor: 'white',
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  analysisTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  closeButton: {
    padding: 8,
  },
  analysisContent: {
    flex: 1,
  },
  analysisResult: {
    padding: 20,
  },
  analysisSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  analysisSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  emotionsContainer: {
    gap: 12,
  },
  emotionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emotionName: {
    fontSize: 14,
    color: '#333',
    width: 60,
    fontWeight: '500',
  },
  emotionBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  emotionBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  emotionIntensity: {
    fontSize: 12,
    color: '#666',
    width: 40,
    textAlign: 'right',
  },
  analysisText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  keywordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordTag: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  keywordText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '500',
  },
});