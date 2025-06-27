import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmotionData, fetchEmotionData } from '../../services/emotionAnalytics';
import { useAuth } from '../../contexts/AuthContext';

// 날짜 유틸리티 함수
const format = (date: Date, formatStr: string): string => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const weekday = weekdays[date.getDay()];
  
  if (formatStr === 'M.d') {
    return `${month}.${day}`;
  } else if (formatStr === 'EEEE') {
    return `${weekday}요일`;
  }
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
};

interface WeeklyEventsSummaryProps {
  selectedWeekOffset: number;
  setSelectedWeekOffset: (offset: number) => void;
  expandedDates: Set<string>;
  toggleDateExpansion: (date: string) => void;
}

const WeeklyEventsSummary: React.FC<WeeklyEventsSummaryProps> = ({
  selectedWeekOffset,
  setSelectedWeekOffset,
  expandedDates,
  toggleDateExpansion,
}) => {
  const { user } = useAuth();
  const [weeklyEmotionData, setWeeklyEmotionData] = useState<EmotionData[]>([]);
  const [isLoadingWeekly, setIsLoadingWeekly] = useState(false);

  // 한주 이벤트 요약용 데이터 로딩 (독립적)
  const loadWeeklyData = async () => {
    if (!user) return;
    
    setIsLoadingWeekly(true);
    
    try {
      const today = new Date();
      const targetDate = new Date();
      targetDate.setDate(today.getDate() - (selectedWeekOffset * 7));
      
      // 해당 주의 시작일과 끝일 계산 (월요일 시작)
      const startOfTargetWeek = new Date(targetDate);
      const dayOfWeek = startOfTargetWeek.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      startOfTargetWeek.setDate(startOfTargetWeek.getDate() + mondayOffset);
      
      const endOfTargetWeek = new Date(startOfTargetWeek);
      endOfTargetWeek.setDate(startOfTargetWeek.getDate() + 6);
      
      // 한주 데이터만 별도로 조회 (상단 필터와 독립적)
      const data = await fetchEmotionData(user.id, startOfTargetWeek, endOfTargetWeek);
      setWeeklyEmotionData(data);
    } catch (err) {
      console.error('주간 데이터 로딩 실패:', err);
    } finally {
      setIsLoadingWeekly(false);
    }
  };

  // 주간 오프셋 변경 시 주간 데이터 로딩
  useEffect(() => {
    loadWeeklyData();
  }, [user, selectedWeekOffset]);
  const today = new Date();
  const targetDate = new Date();
  targetDate.setDate(today.getDate() - (selectedWeekOffset * 7));
  
  // 주의 시작일과 끝일 계산 (월요일 시작)
  const startOfWeek = new Date(targetDate);
  const dayOfWeek = startOfWeek.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  startOfWeek.setDate(startOfWeek.getDate() + mondayOffset);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  
  // 해당 주의 데이터 필터링 (이제 weeklyEmotionData 사용)
  const weekData = weeklyEmotionData;
  
  // 최신 날짜가 상단에 오도록 정렬
  weekData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  // 날짜별로 데이터 그룹화
  const groupedByDate = weekData.reduce((acc, item) => {
    const dateKey = item.date;
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(item);
    return acc;
  }, {} as Record<string, typeof weekData>);

  // 주간 통계 계산
  const weekStats = {
    totalDays: Object.keys(groupedByDate).length,
    totalEntries: weekData.length,
    dominantMood: weekData.length > 0 ? getMostFrequentMood(weekData) : null,
    emotionDiversity: [...new Set(weekData.flatMap(item => item.emotions))].length,
    averageEmotionsPerDay: weekData.length > 0 ? (weekData.reduce((sum, item) => sum + item.emotions.length, 0) / weekData.length).toFixed(1) : '0'
  };

  // 가장 빈번한 기분 계산
  function getMostFrequentMood(data: EmotionData[]) {
    const moodCounts = { positive: 0, neutral: 0, negative: 0 };
    data.forEach(item => {
      moodCounts[item.mood]++;
    });
    return Object.entries(moodCounts).reduce((a, b) => moodCounts[a[0] as keyof typeof moodCounts] > moodCounts[b[0] as keyof typeof moodCounts] ? a : b)[0];
  }

  // 기분 이모지 매핑
  const getMoodEmoji = (mood: string) => {
    switch (mood) {
      case 'positive': return '😊';
      case 'negative': return '😔';
      case 'neutral': return '😐';
      default: return '📝';
    }
  };

  // 기분 텍스트 매핑
  const getMoodText = (mood: string) => {
    switch (mood) {
      case 'positive': return '긍정적';
      case 'negative': return '부정적';
      case 'neutral': return '평온';
      default: return '보통';
    }
  };

  // 주간 인사이트 생성
  const generateWeeklyInsight = () => {
    if (weekData.length === 0) {
      return '이번 주에는 아직 일기를 작성하지 않았어요.';
    }

    const { totalDays, dominantMood, emotionDiversity } = weekStats;
    const insight = [];

    if (totalDays === 7) {
      insight.push('매일 일기를 작성했어요! 🎉');
    } else if (totalDays >= 5) {
      insight.push('꾸준히 일기를 작성하고 있어요! 👏');
    } else if (totalDays >= 3) {
      insight.push('일기 작성을 잘 하고 있어요.');
    }

    if (dominantMood) {
      insight.push(`주로 ${getMoodText(dominantMood)}한 감정을 많이 느꼈어요.`);
    }

    if (emotionDiversity >= 10) {
      insight.push(`${emotionDiversity}가지 다양한 감정을 경험했어요.`);
    }

    return insight.length > 0 ? insight.join(' ') : '이번 주의 감정 상태를 기록하고 있어요.';
  };

  return (
    <View style={styles.weeklyEventsCard}>
      <View style={styles.weeklyEventsHeader}>
        <View>
          <Text style={styles.chartTitle}>한주 이벤트 요약</Text>
          <Text style={styles.chartSubtitle}>AI 분석 완료된 내용을 바탕으로 이벤트를 정리했어요</Text>
        </View>
        
        {/* 주간 선택 네비게이션 */}
        <View style={styles.weekNavigation}>
          <TouchableOpacity
            style={[
              styles.weekNavButton,
              selectedWeekOffset >= 8 && styles.weekNavButtonDisabled
            ]}
            onPress={() => setSelectedWeekOffset(prev => prev + 1)}
            disabled={selectedWeekOffset >= 8}
          >
            <Ionicons name="chevron-back" size={16} color="#6B7280" />
          </TouchableOpacity>
          
          <View style={styles.weekNavCenter}>
            <Text style={styles.weekNavTitle}>
              {selectedWeekOffset === 0 ? "이번 주" : 
               selectedWeekOffset === 1 ? "지난 주" : 
               `${selectedWeekOffset}주 전`}
            </Text>
            <Text style={styles.weekNavDate}>
              {format(startOfWeek, 'M.d')} - {format(endOfWeek, 'M.d')}
            </Text>
          </View>
          
          <TouchableOpacity
            style={[
              styles.weekNavButton,
              selectedWeekOffset <= 0 && styles.weekNavButtonDisabled
            ]}
            onPress={() => setSelectedWeekOffset(prev => Math.max(0, prev - 1))}
            disabled={selectedWeekOffset <= 0}
          >
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 주간 통계 요약 */}
      {weekData.length > 0 && (
        <View style={styles.weekStatsContainer}>
          <View style={styles.weekStatsRow}>
            <View style={styles.weekStatItem}>
              <Text style={styles.weekStatNumber}>{weekStats.totalDays}</Text>
              <Text style={styles.weekStatLabel}>일 작성</Text>
            </View>
            <View style={styles.weekStatItem}>
              <Text style={styles.weekStatNumber}>{weekStats.totalEntries}</Text>
              <Text style={styles.weekStatLabel}>총 일기</Text>
            </View>
            <View style={styles.weekStatItem}>
              <Text style={styles.weekStatEmoji}>
                {weekStats.dominantMood && getMoodEmoji(weekStats.dominantMood)}
              </Text>
              <Text style={styles.weekStatLabel}>
                {weekStats.dominantMood && getMoodText(weekStats.dominantMood)}
              </Text>
            </View>
            <View style={styles.weekStatItem}>
              <Text style={styles.weekStatNumber}>{weekStats.emotionDiversity}</Text>
              <Text style={styles.weekStatLabel}>감정 종류</Text>
            </View>
          </View>
          
          <View style={styles.weekInsightContainer}>
            <Text style={styles.weekInsightText}>{generateWeeklyInsight()}</Text>
          </View>
        </View>
      )}
      
      {/* 선택된 주의 데이터 표시 */}
      {isLoadingWeekly ? (
        <View style={styles.loadingWeeklyContainer}>
          <ActivityIndicator size="small" color="#6366F1" />
          <Text style={styles.loadingWeeklyText}>주간 데이터 로딩 중...</Text>
        </View>
      ) : weekData.length === 0 ? (
        <View style={styles.noWeekDataContainer}>
          <Text style={styles.noWeekDataText}>
            {selectedWeekOffset === 0 ? "이번 주에" : `${selectedWeekOffset}주 전에`} AI 분석 완료된 일기가 없습니다.
          </Text>
          <Text style={styles.noWeekDataSubText}>
            일기를 작성하고 AI 분석을 받으면 주간 이벤트 요약을 확인할 수 있어요!
          </Text>
        </View>
      ) : (
        <View style={styles.weekEventsList}>
          {Object.entries(groupedByDate)
            .sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime())
            .map(([date, dayEntries]) => {
              const isExpanded = expandedDates.has(date);
              const hasMultipleEntries = dayEntries.length > 1;
              const mainEmotions = dayEntries.flatMap(entry => entry.emotions).slice(0, 3);
              const uniqueEmotions = [...new Set(mainEmotions)];

              return (
                <View key={date} style={styles.weekEventItem}>
                  {/* 날짜 헤더 */}
                  <TouchableOpacity 
                    style={styles.weekEventHeader}
                    onPress={() => hasMultipleEntries && toggleDateExpansion(date)}
                    disabled={!hasMultipleEntries}
                  >
                    <View style={styles.weekEventHeaderLeft}>
                      <View style={styles.weekEventDate}>
                        <Text style={styles.weekEventDateText}>
                          {format(new Date(date), 'M.d')}
                        </Text>
                        <Text style={styles.weekEventDayText}>
                          {format(new Date(date), 'EEEE')}
                        </Text>
                        {hasMultipleEntries && (
                          <View style={styles.multipleEntriesBadge}>
                            <Text style={styles.multipleEntriesBadgeText}>
                              {dayEntries.length}개 일기
                            </Text>
                          </View>
                        )}
                      </View>
                      {uniqueEmotions.length > 0 && (
                        <View style={styles.emotionTags}>
                          {uniqueEmotions.map((emotion, idx) => (
                            <View key={idx} style={styles.emotionTag}>
                              <Text style={styles.emotionTagText}>{emotion}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                    
                    {hasMultipleEntries && (
                      <Ionicons 
                        name={isExpanded ? "chevron-up" : "chevron-down"} 
                        size={16} 
                        color="#9CA3AF" 
                      />
                    )}
                  </TouchableOpacity>
                  
                  {/* 단일 일기이거나 접혀있을 때 대표 내용 표시 */}
                  {(!hasMultipleEntries || !isExpanded) && (
                    <View style={styles.weekEventContent}>
                      <Text style={styles.weekEventText}>
                        {hasMultipleEntries ? (
                          dayEntries[0].analysis?.behaviorSummary || 
                          `${uniqueEmotions.slice(0, 2).join(', ')}을(를) 느꼈던 하루`
                        ) : (
                          dayEntries[0].analysis?.behaviorSummary || 
                          `${uniqueEmotions.slice(0, 2).join(', ')}을(를) 느꼈던 하루`
                        )}
                      </Text>
                      
                      {/* 격려 메시지 */}
                      {dayEntries[0].analysis?.encouragementMessage && (
                        <Text style={styles.weekEventEncouragement}>
                          💡 {dayEntries[0].analysis.encouragementMessage}
                        </Text>
                      )}
                    </View>
                  )}

                  {/* 펼쳐진 상태일 때 개별 일기들 표시 */}
                  {hasMultipleEntries && isExpanded && (
                    <View style={styles.expandedEntries}>
                      {dayEntries.map((entry, idx) => (
                        <View key={idx} style={styles.expandedEntry}>
                          <View style={styles.expandedEntryDot} />
                          <View style={styles.expandedEntryContent}>
                            {entry.emotions.length > 0 && (
                              <View style={styles.expandedEmotionTags}>
                                {entry.emotions.slice(0, 3).map((emotion, emotionIdx) => (
                                  <View key={emotionIdx} style={styles.expandedEmotionTag}>
                                    <Text style={styles.expandedEmotionTagText}>{emotion}</Text>
                                  </View>
                                ))}
                              </View>
                            )}
                            <Text style={styles.expandedEntryText}>
                              {entry.analysis?.behaviorSummary || 
                               `${entry.emotions.slice(0, 2).join(', ')}을(를) 느꼈던 순간`}
                            </Text>
                            {entry.analysis?.encouragementMessage && (
                              <Text style={styles.expandedEntryEncouragement}>
                                💡 {entry.analysis.encouragementMessage}
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  weeklyEventsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    margin: 16,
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
  weeklyEventsHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  chartSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  weekNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  weekNavButton: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  weekNavButtonDisabled: {
    opacity: 0.5,
  },
  weekNavCenter: {
    minWidth: 120,
    alignItems: 'center',
  },
  weekNavTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  weekNavDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  weekStatsContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  weekStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  weekStatItem: {
    alignItems: 'center',
  },
  weekStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  weekStatEmoji: {
    fontSize: 24,
  },
  weekStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  weekInsightContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  weekInsightText: {
    fontSize: 14,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 20,
  },
  noWeekDataContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noWeekDataText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  noWeekDataSubText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  weekEventsList: {
    gap: 12,
  },
  weekEventItem: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  weekEventHeader: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekEventHeaderLeft: {
    flex: 1,
    gap: 12,
  },
  weekEventDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekEventDateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  weekEventDayText: {
    fontSize: 12,
    color: '#6B7280',
  },
  multipleEntriesBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  multipleEntriesBadgeText: {
    fontSize: 12,
    color: '#6366F1',
  },
  emotionTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  emotionTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  emotionTagText: {
    fontSize: 12,
    color: '#6B7280',
  },
  weekEventContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  weekEventText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
    marginBottom: 8,
  },
  weekEventEncouragement: {
    fontSize: 12,
    color: '#6366F1',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  expandedEntries: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  expandedEntry: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  expandedEntryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366F1',
    marginTop: 8,
    opacity: 0.4,
  },
  expandedEntryContent: {
    flex: 1,
  },
  expandedEmotionTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  expandedEmotionTag: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  expandedEmotionTagText: {
    fontSize: 12,
    color: '#6366F1',
  },
  expandedEntryText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
    marginBottom: 4,
  },
  expandedEntryEncouragement: {
    fontSize: 12,
    color: '#6366F1',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  loadingWeeklyContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  loadingWeeklyText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
});

export default WeeklyEventsSummary;