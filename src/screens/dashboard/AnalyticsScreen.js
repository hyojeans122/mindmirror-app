import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';

export default function AnalyticsScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>감정 분석</Text>
        <Text style={styles.subtitle}>나의 마음 여행 기록</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.comingSoonCard}>
          <Text style={styles.comingSoonIcon}>📊</Text>
          <Text style={styles.comingSoonTitle}>감정 차트 준비 중</Text>
          <Text style={styles.comingSoonText}>
            곧 아름다운 감정 분석 차트를{'\n'}
            만나보실 수 있습니다!
          </Text>
          
          <View style={styles.featureList}>
            <Text style={styles.featureItem}>✨ 감정 트렌드 분석</Text>
            <Text style={styles.featureItem}>📈 월간 감정 변화</Text>
            <Text style={styles.featureItem}>🎯 성찰 질문 모음</Text>
            <Text style={styles.featureItem}>💡 개인화된 인사이트</Text>
          </View>
        </View>

        <View style={styles.tempStatsCard}>
          <Text style={styles.tempStatsTitle}>현재 통계</Text>
          <View style={styles.tempStatsGrid}>
            <View style={styles.tempStatItem}>
              <Text style={styles.tempStatNumber}>0</Text>
              <Text style={styles.tempStatLabel}>총 일기</Text>
            </View>
            <View style={styles.tempStatItem}>
              <Text style={styles.tempStatNumber}>0</Text>
              <Text style={styles.tempStatLabel}>AI 분석</Text>
            </View>
            <View style={styles.tempStatItem}>
              <Text style={styles.tempStatNumber}>0</Text>
              <Text style={styles.tempStatLabel}>연속 기록</Text>
            </View>
          </View>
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
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  comingSoonCard: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E1E5E9',
  },
  comingSoonIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  comingSoonTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  comingSoonText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 25,
  },
  featureList: {
    alignItems: 'flex-start',
    gap: 8,
  },
  featureItem: {
    fontSize: 14,
    color: '#555',
    marginBottom: 2,
  },
  tempStatsCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E1E5E9',
  },
  tempStatsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  tempStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tempStatItem: {
    alignItems: 'center',
  },
  tempStatNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 5,
  },
  tempStatLabel: {
    fontSize: 12,
    color: '#666',
  },
});
