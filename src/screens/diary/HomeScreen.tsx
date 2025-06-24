import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useDiaries } from '../../hooks/useDiary';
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

  // 새로운 커스텀 훅 사용 - 자동 캐시 관리
  const {
    data: diaries = [],
    isLoading,
    error,
    refetch,
  } = useDiaries();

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

  const todayDiaries = diaries.filter(diary => diary.entry_date === getTodayString());
  const recentDiaries = diaries.slice(0, 10);

  return (
    <View style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          안녕하세요, {profile?.full_name || '사용자'}님! 👋
        </Text>
        <Text style={styles.subGreeting}>
          오늘의 마음은 어떠신가요?
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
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
                onPress={() => {
                  // 이제 같은 홈 스택 내에서 DiaryDetail로 이동
                  navigation.navigate('DiaryDetail', { diary });
                }}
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

        {/* 최근 일기 섹션 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>최근 기록들</Text>
          
          {isLoading ? (
            <Text style={styles.loadingText}>일기를 불러오는 중...</Text>
          ) : recentDiaries.length > 0 ? (
            <View style={styles.diariesContainer}>
              {recentDiaries.map((diary) => (
                <TouchableOpacity
                  key={diary.id}
                  style={styles.diaryCard}
                  onPress={() => {
                    // 이제 같은 홈 스택 내에서 DiaryDetail로 이동
                    navigation.navigate('DiaryDetail', { diary });
                  }}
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
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>아직 작성된 일기가 없습니다</Text>
              <Text style={styles.emptyStateSubtext}>
                첫 번째 일기를 작성해보세요!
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
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5E9',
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
  content: {
    flex: 1,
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
});
