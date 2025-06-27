import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { 
  fetchEmotionData, 
  generateDistributionData, 
  analyzeMoodTrend,
  type EmotionData,
  type EmotionDistributionData,
  type MoodTrendAnalysis,
} from '../../services/emotionAnalytics';
import WeeklyEventsSummary from '../../components/dashboard/WeeklyEventsSummary';

// 날짜 유틸리티 함수
const subDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
};

// 기간 선택 옵션들
const DATE_RANGES = [
  { label: '7일', days: 7 },
  { label: '30일', days: 30 },
  { label: '90일', days: 90 },
  { label: '전체', days: 0 }
];

interface DashboardScreenProps {
  navigation?: any;
}

/**
 * 감정 시각화 대시보드 컴포넌트 - React Native 버전
 */
const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const [selectedRange, setSelectedRange] = useState<number>(30);
  const [emotionData, setEmotionData] = useState<EmotionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWeekOffset, setSelectedWeekOffset] = useState(0);
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());
  
  // 날짜 범위 계산
  const today = new Date();
  const startDate = selectedRange === 0 ? null : subDays(today, selectedRange);
  const endDate = new Date('2030-12-31');

  // 감정 데이터 로딩
  const loadEmotionData = async (showRefreshIndicator = false) => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    
    if (!showRefreshIndicator) {
      setIsLoading(true);
    }
    setError(null);
    
    try {
      const data = await fetchEmotionData(user.id, startDate, endDate);
      setEmotionData(data);
    } catch (err) {
      console.error('감정 데이터 로딩 실패:', err);
      setError('감정 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
      if (showRefreshIndicator) {
        setIsRefreshing(false);
      }
    }
  };

  // 새로고침 핸들러
  const onRefresh = () => {
    setIsRefreshing(true);
    loadEmotionData(true);
  };

  // 컴포넌트 마운트 시 및 기간 변경 시 데이터 로딩
  useEffect(() => {
    loadEmotionData();
  }, [user, selectedRange]);

  // 차트용 데이터 생성
  const distributionData = generateDistributionData(emotionData);
  const moodTrend = analyzeMoodTrend(emotionData);

  // 날짜별 접기/펼치기 토글 함수
  const toggleDateExpansion = (date: string) => {
    setExpandedDates(prev => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

  // 비회원용 빈 상태 컴포넌트
  const GuestEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateCard}>
        <View style={styles.emptyStateIcon}>
          <Text style={styles.emptyStateEmoji}>📊</Text>
        </View>
        <Text style={styles.emptyStateTitle}>감정 분석 대시보드</Text>
        <Text style={styles.emptyStateDescription}>
          로그인하고 일기를 작성하면{'\n'}
          AI가 분석한 감정 패턴을 확인할 수 있어요
        </Text>
        <TouchableOpacity 
          style={styles.emptyStateButton}
          onPress={() => navigation?.navigate('Auth')}
        >
          <Text style={styles.emptyStateButtonText}>일기 작성하러 가기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // 로딩 상태
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>감정 데이터를 분석하고 있습니다...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => loadEmotionData()}
          >
            <Text style={styles.retryButtonText}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#6366F1"
          />
        }
      >
        {/* 헤더 영역 */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>분석 대시보드</Text>
            <Text style={styles.subtitle}>
              AI가 분석한 나의 감정 패턴을 확인해보세요
            </Text>
          </View>
          
          {/* 기간 선택 */}
          <View style={styles.dateRangeContainer}>
            <View style={styles.dateRangeCard}>
              <View style={styles.dateRangeButtons}>
                {DATE_RANGES.map((range) => (
                  <TouchableOpacity
                    key={range.days}
                    style={[
                      styles.dateRangeButton,
                      selectedRange === range.days && styles.dateRangeButtonActive
                    ]}
                    onPress={() => setSelectedRange(range.days)}
                  >
                    <Text style={[
                      styles.dateRangeButtonText,
                      selectedRange === range.days && styles.dateRangeButtonTextActive
                    ]}>
                      {range.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* 데이터가 없는 경우 */}
        {!user ? (
          <GuestEmptyState />
        ) : emotionData.length === 0 ? (
          <GuestEmptyState />
        ) : (
          <>
            {/* 주요 통계 카드들 */}
            <View style={styles.statsContainer}>
              <View style={styles.statsCard}>
                <Text style={styles.statsNumber}>{emotionData.length}</Text>
                <Text style={styles.statsLabel}>총 일기 수</Text>
                <Text style={styles.statsSubLabel}>(AI 분석 완료)</Text>
              </View>
              
              <View style={styles.statsCard}>
                <Text style={styles.statsNumber}>
                  {selectedRange === 0 ? '전체' : `${selectedRange}일`}
                </Text>
                <Text style={styles.statsLabel}>분석 기간</Text>
              </View>
            </View>

            {/* 차트 영역 */}
            <View style={styles.chartsContainer}>
              {/* 하단 그리드 */}
              <View style={styles.chartGrid}>
                {/* 감정 통계 */}
                <View style={styles.chartCard}>
                  <View style={styles.chartHeader}>
                    <Text style={styles.chartTitle}>감정 통계</Text>
                    <Text style={styles.chartSubtitle}>일기에서 가장 많이 나타난 감정들</Text>
                  </View>
                  
                  <View style={styles.emotionList}>
                    {distributionData.slice(0, 5).map((emotion, index) => (
                      <View key={emotion.emotion} style={styles.emotionItem}>
                        <View style={styles.emotionItemLeft}>
                          <View style={[
                            styles.emotionRank,
                            { backgroundColor: 
                              index === 0 ? '#3B82F6' :
                              index === 1 ? '#10B981' :
                              index === 2 ? '#F59E0B' :
                              index === 3 ? '#8B5CF6' :
                              '#6B7280'
                            }
                          ]}>
                            <Text style={styles.emotionRankText}>{index + 1}</Text>
                          </View>
                          <View>
                            <Text style={styles.emotionName}>{emotion.emotion}</Text>
                            {emotion.diaryCount && (
                              <Text style={styles.emotionSubText}>
                                {emotion.diaryCount}개 일기에서 등장
                              </Text>
                            )}
                          </View>
                        </View>
                        <View style={styles.emotionItemRight}>
                          <Text style={styles.emotionPercentage}>
                            {emotion.percentage}%
                          </Text>
                          <Text style={styles.emotionCount}>
                            {emotion.count}회
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>

                {/* 감정 다양성 분석 */}
                <View style={styles.chartCard}>
                  <View style={styles.chartHeader}>
                    <Text style={styles.chartTitle}>감정 다양성</Text>
                    <Text style={styles.chartSubtitle}>얼마나 다양한 감정을 경험했는지</Text>
                  </View>
                  
                  <View style={styles.diversityContainer}>
                    <View style={styles.diversityCenter}>
                      <View style={styles.diversityCircle}>
                        <Text style={styles.diversityNumber}>{distributionData.length}</Text>
                      </View>
                      <Text style={styles.diversityText}>가지 감정을 경험했어요</Text>
                      <Text style={styles.diversitySubText}>
                        총 {emotionData.length}개 일기에서 분석
                      </Text>
                    </View>

                    <View style={styles.diversityInsight}>
                      <Text style={styles.insightTitle}>💡 알고 계셨나요?</Text>
                      <Text style={styles.insightText}>
                        다양한 감정을 경험하는 것은 정상적이며{'\n'}
                        건강한 정신 상태의 신호입니다
                      </Text>
                      {emotionData.length > 1 && (
                        <View style={styles.insightStats}>
                          <Text style={styles.insightStatsText}>
                            평균적으로 하루에{' '}
                            <Text style={styles.insightStatsHighlight}>
                              {Math.round((distributionData.reduce((sum, e) => sum + e.count, 0) / emotionData.length) * 10) / 10}
                            </Text>
                            가지 감정을 느끼고 계세요
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 한주 이벤트 요약 섹션 */}
            <WeeklyEventsSummary
              selectedWeekOffset={selectedWeekOffset}
              setSelectedWeekOffset={setSelectedWeekOffset}
              expandedDates={expandedDates}
              toggleDateExpansion={toggleDateExpansion}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// 스타일 정의
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  headerContent: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  dateRangeContainer: {
    alignItems: 'center',
  },
  dateRangeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  dateRangeButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  dateRangeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dateRangeButtonActive: {
    backgroundColor: '#6366F1',
  },
  dateRangeButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
  dateRangeButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 48,
  },
  emptyStateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  emptyStateIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0F4FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyStateEmoji: {
    fontSize: 28,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 64,
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  statsCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsSubLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 2,
  },
  chartsContainer: {
    paddingHorizontal: 16,
  },
  chartGrid: {
    gap: 16,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  chartHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  chartSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  emotionList: {
    gap: 16,
  },
  emotionItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emotionItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emotionRank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emotionRankText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  emotionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  emotionSubText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emotionItemRight: {
    alignItems: 'flex-end',
  },
  emotionPercentage: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  emotionCount: {
    fontSize: 12,
    color: '#6B7280',
  },
  diversityContainer: {
    gap: 24,
  },
  diversityCenter: {
    alignItems: 'center',
  },
  diversityCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  diversityNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  diversityText: {
    fontSize: 16,
    color: '#1F2937',
  },
  diversitySubText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  diversityInsight: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  insightText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  insightStats: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  insightStatsText: {
    fontSize: 12,
    color: '#6B7280',
  },
  insightStatsHighlight: {
    fontWeight: '600',
    color: '#1F2937',
  },
});

export default DashboardScreen;