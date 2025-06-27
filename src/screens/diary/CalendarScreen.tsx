import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useDiaries } from '../../hooks/useDiary';
import { useAuth } from '../../contexts/AuthContext';
import { formatKoreanDate, getTodayString } from '../../utils/dateUtils';
import { StackNavigationProp } from '@react-navigation/stack';
import { HomeStackParamList } from '../../types/navigation';

type CalendarScreenNavigationProp = StackNavigationProp<HomeStackParamList, 'CalendarView'>;

interface Props {
  navigation: CalendarScreenNavigationProp;
}

interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  entry_date: string;
  is_analyzed?: boolean;
}

export default function CalendarScreen({ navigation }: Props) {
  const { user, profile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  // 전체 일기 데이터 가져오기
  const {
    data: diaries = [],
    isLoading,
    error,
    refetch,
  } = useDiaries(1000, 0); // 많은 수의 일기를 가져와서 캘린더에 표시

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  // 날짜별 일기 데이터 그룹화
  const diariesByDate = useMemo(() => {
    const grouped: Record<string, DiaryEntry[]> = {};
    (diaries as DiaryEntry[]).forEach(diary => {
      const date = diary.entry_date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(diary);
    });
    return grouped;
  }, [diaries]);

  // 캘린더 마킹 데이터 생성
  const markedDates = useMemo(() => {
    const marked: any = {};
    
    // 일기가 있는 날짜들 마킹
    Object.keys(diariesByDate).forEach(date => {
      const diariesForDate = diariesByDate[date];
      const hasAnalyzed = diariesForDate.some(diary => diary.is_analyzed);
      
      marked[date] = {
        marked: true,
        dotColor: hasAnalyzed ? '#10B981' : '#6B7280', // AI 분석 완료 여부에 따라 색상 변경
        activeOpacity: 0.7,
      };
    });

    // 선택된 날짜 마킹
    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: '#007AFF',
        selectedTextColor: 'white',
      };
    }

    return marked;
  }, [diariesByDate, selectedDate]);

  // 선택된 날짜의 일기들
  const selectedDateDiaries = diariesByDate[selectedDate] || [];

  const handleDatePress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  const handleDiaryPress = (diary: DiaryEntry) => {
    navigation.navigate('DiaryDetail', { diary });
  };

  const handleWriteDiary = () => {
    navigation.navigate('DiaryWrite', {
      date: selectedDate,
    });
  };

  const renderDiaryCard = (diary: DiaryEntry, index: number) => (
    <TouchableOpacity
      key={diary.id}
      style={styles.diaryCard}
      onPress={() => handleDiaryPress(diary)}
    >
      <View style={styles.diaryHeader}>
        <Text style={styles.diaryTitle} numberOfLines={1}>
          {diary.title}
        </Text>
        {diary.is_analyzed && (
          <View style={styles.analyzedBadge}>
            <Text style={styles.analyzedBadgeText}>✨ AI 분석</Text>
          </View>
        )}
      </View>
      <Text style={styles.diaryPreview} numberOfLines={3}>
        {diary.content}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <Text style={styles.title}>일기 캘린더</Text>
          <Text style={styles.subtitle}>
            날짜를 선택하여 해당 날의 일기를 확인하세요
          </Text>
        </View>

        {/* 캘린더 */}
        <View style={styles.calendarContainer}>
          <Calendar
            onDayPress={handleDatePress}
            markedDates={markedDates}
            monthFormat={'yyyy년 MM월'}
            theme={{
              backgroundColor: '#ffffff',
              calendarBackground: '#ffffff',
              textSectionTitleColor: '#b6c1cd',
              selectedDayBackgroundColor: '#007AFF',
              selectedDayTextColor: '#ffffff',
              todayTextColor: '#007AFF',
              dayTextColor: '#2d4150',
              textDisabledColor: '#d9e1e8',
              dotColor: '#00adf5',
              selectedDotColor: '#ffffff',
              arrowColor: '#007AFF',
              disabledArrowColor: '#d9e1e8',
              monthTextColor: '#2d4150',
              indicatorColor: '#007AFF',
              textDayFontFamily: 'System',
              textMonthFontFamily: 'System',
              textDayHeaderFontFamily: 'System',
              textDayFontWeight: '400',
              textMonthFontWeight: 'bold',
              textDayHeaderFontWeight: '400',
              textDayFontSize: 16,
              textMonthFontSize: 18,
              textDayHeaderFontSize: 14,
            }}
            style={styles.calendar}
          />
        </View>

        {/* 범례 */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
            <Text style={styles.legendText}>AI 분석 완료</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#6B7280' }]} />
            <Text style={styles.legendText}>일기 작성됨</Text>
          </View>
        </View>

        {/* 선택된 날짜 정보 */}
        <View style={styles.selectedDateContainer}>
          <View style={styles.selectedDateHeader}>
            <Text style={styles.selectedDateTitle}>
              {formatKoreanDate(selectedDate)}
            </Text>
            <TouchableOpacity
              style={styles.writeButton}
              onPress={handleWriteDiary}
            >
              <Text style={styles.writeButtonText}>+ 일기 작성</Text>
            </TouchableOpacity>
          </View>

          {/* 해당 날짜의 일기들 */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>일기를 불러오는 중...</Text>
            </View>
          ) : selectedDateDiaries.length > 0 ? (
            <View style={styles.diariesContainer}>
              {selectedDateDiaries.map((diary, index) => renderDiaryCard(diary, index))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                이 날에는 작성된 일기가 없습니다
              </Text>
              <Text style={styles.emptySubtext}>
                위의 "일기 작성" 버튼을 눌러 새로운 일기를 작성해보세요
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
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
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  calendarContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  calendar: {
    borderRadius: 12,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 14,
    color: '#6B7280',
  },
  selectedDateContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  selectedDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectedDateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  writeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  writeButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  diariesContainer: {
    gap: 12,
  },
  diaryCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  diaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  diaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  analyzedBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  analyzedBadgeText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '500',
  },
  diaryPreview: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
});