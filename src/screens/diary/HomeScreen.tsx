import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useInfiniteDiaries } from '../../hooks/useDiary';
import { useAuth } from '../../contexts/AuthContext';
import { formatKoreanDate, getRelativeDate, getTodayString } from '../../utils/dateUtils';
import { StackNavigationProp } from '@react-navigation/stack';
import { HomeStackParamList } from '../../types/navigation';

type HomeScreenNavigationProp = StackNavigationProp<HomeStackParamList, 'HomeMain'>;

interface Props {
  navigation: HomeScreenNavigationProp;
}

export default function HomeScreen({ navigation }: Props) {
  const { user, profile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  // 무한 스크롤 훅 사용
  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteDiaries(20);

  // 디버깅용 로그
  useEffect(() => {
    console.log('📱 HomeScreen 무한스크롤 상태:', {
      totalPages: data?.pages?.length || 0,
      totalDiaries: data?.pages?.flat()?.length || 0,
      hasNextPage,
      isFetchingNextPage,
      isLoading
    });
  }, [data, hasNextPage, isFetchingNextPage, isLoading]);

  // 모든 페이지의 일기들을 하나의 배열로 합치기
  const allDiaries = useMemo(() => {
    return data?.pages.flat() || [];
  }, [data]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleWriteDiary = () => {
    navigation.navigate('DiaryWrite', {
      date: getTodayString(),
    });
  };

  const todayDiaries = allDiaries.filter(diary => diary.entry_date === getTodayString());

  // 리스트 항목 렌더링 함수
  const renderDiaryItem = ({ item: diary, index }: { item: any; index: number }) => {
    // 오늘 일기들은 리스트에서 제외 (상단에 별도 표시)
    const isToday = diary.entry_date === getTodayString();
    if (isToday) return null;

    return (
      <TouchableOpacity
        style={styles.diaryCard}
        onPress={() => navigation.navigate('DiaryDetail', { diary })}
      >
        <View style={styles.diaryHeader}>
          <Text style={styles.diaryTitle}>{diary.title}</Text>
          <Text style={styles.diaryDate}>
            {getRelativeDate(diary.entry_date)}
          </Text>
        </View>
        <Text style={styles.diaryPreview} numberOfLines={3}>
          {diary.content}
        </Text>
        <View style={styles.diaryFooter}>
          <Text style={styles.diaryDateFull}>
            {formatKoreanDate(diary.entry_date)}
          </Text>
          {diary.is_analyzed && (
            <Text style={styles.analyzedBadge}>✨ AI 분석</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // 푸터 렌더링 (로딩 인디케이터)
  const renderFooter = () => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color="#007AFF" />
        <Text style={styles.loadingText}>더 많은 일기를 불러오는 중...</Text>
      </View>
    );
  };

  // 리스트 헤더 렌더링 (오늘의 일기, 작성 버튼)
  const renderHeader = () => (
    <>
      {/* 헤더 */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>
              안녕하세요, {profile?.full_name || '사용자'}님! 👋
            </Text>
            <Text style={styles.subGreeting}>
              오늘의 마음은 어떠신가요?
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.calendarButton}
            onPress={() => navigation.navigate('CalendarView')}
          >
            <Text style={styles.calendarButtonText}>📅 캘린더</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 오늘의 일기 섹션 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>오늘의 기록</Text>
          <Text style={styles.sectionSubtitle}>
            {formatKoreanDate(getTodayString())}
          </Text>
        </View>

        {todayDiaries.length > 0 ? (
          <View style={styles.todayDiariesContainer}>
            {todayDiaries.map((diary, index) => (
              <TouchableOpacity 
                key={diary.id} 
                style={styles.todayDiaryCard}
                onPress={() => navigation.navigate('DiaryDetail', { diary })}
              >
                <Text style={styles.todayDiaryTitle}>{diary.title}</Text>
                <Text style={styles.todayDiaryPreview} numberOfLines={2}>
                  {diary.content}
                </Text>
                {diary.is_analyzed && (
                  <Text style={styles.analyzedBadge}>AI 분석 완료 ✨</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <TouchableOpacity style={styles.emptyTodayCard} onPress={handleWriteDiary}>
            <Text style={styles.emptyTodayText}>
              아직 오늘의 일기가 없습니다
            </Text>
            <Text style={styles.emptyTodaySubtext}>
              탭해서 첫 번째 일기를 작성해보세요
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 빠른 작성 버튼 */}
      <TouchableOpacity style={styles.writeButton} onPress={handleWriteDiary}>
        <Text style={styles.writeButtonText}>✏️ 새 일기 작성</Text>
      </TouchableOpacity>

      {/* 최근 일기 섹션 헤더 */}
      <View style={styles.recentSection}>
        <Text style={styles.sectionTitle}>모든 기록들</Text>
        <Text style={styles.sectionSubtitle}>스크롤하여 더 많은 일기를 확인하세요</Text>
      </View>
    </>
  );

  // 로딩 상태
  if (isLoading) {
    return (
      <View style={[styles.container, styles.centeredContainer]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>일기를 불러오는 중...</Text>
      </View>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <View style={[styles.container, styles.centeredContainer]}>
        <Text style={styles.errorText}>일기를 불러오는데 실패했습니다</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
          <Text style={styles.retryButtonText}>다시 시도</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 오늘이 아닌 일기들만 필터링 (FlatList용 데이터)
  const nonTodayDiaries = allDiaries.filter(diary => diary.entry_date !== getTodayString());

  return (
    <View style={styles.container}>
      <FlatList
        data={nonTodayDiaries}
        renderItem={renderDiaryItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        onEndReached={() => {
          console.log('📱 onEndReached 호출됨:', { hasNextPage, isFetchingNextPage });
          if (hasNextPage && !isFetchingNextPage) {
            console.log('📱 fetchNextPage 실행');
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        style={styles.flatList}
        contentContainerStyle={styles.flatListContent}
        ListEmptyComponent={() => (
          nonTodayDiaries.length === 0 && !isLoading ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>아직 작성된 일기가 없습니다</Text>
              <Text style={styles.emptyStateSubtext}>
                첫 번째 일기를 작성해보세요!
              </Text>
            </View>
          ) : null
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  flatList: {
    flex: 1,
  },
  flatListContent: {
    flexGrow: 1,
  },
  centeredContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  subGreeting: {
    fontSize: 14,
    color: '#666',
  },
  calendarButton: {
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  calendarButtonText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '600',
  },
  recentSection: {
    padding: 20,
    paddingBottom: 10,
  },
  section: {
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  todayDiariesContainer: {
    gap: 10,
  },
  todayDiaryCard: {
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  todayDiaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  todayDiaryPreview: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  emptyTodayCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E1E5E9',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyTodayText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptyTodaySubtext: {
    fontSize: 14,
    color: '#999',
  },
  writeButton: {
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  writeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  diariesContainer: {
    gap: 15,
  },
  diaryCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E5E9',
    marginHorizontal: 20,
    marginBottom: 15,
  },
  diaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  diaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  diaryDate: {
    fontSize: 12,
    color: '#666',
  },
  diaryPreview: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    marginBottom: 10,
  },
  diaryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diaryDateFull: {
    fontSize: 12,
    color: '#999',
  },
  analyzedBadge: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  loadingText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
  },
  loadingFooter: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
