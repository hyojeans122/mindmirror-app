/**
 * 감정 분석 및 데이터 처리 서비스 - React Native 버전
 * OpenAI 분석 결과를 시각화용 데이터로 변환하는 핵심 서비스
 */

import { supabase } from './supabase';

// 감정 데이터 타입 정의
export interface EmotionData {
  id: string;
  date: string; // YYYY-MM-DD 형식
  emotions: string[]; // 감정 태그 배열
  emotionScores: Record<string, number>; // 감정별 점수
  dominantEmotion: string; // 가장 강한 감정
  mood: 'positive' | 'neutral' | 'negative';
  sentiment?: number; // -1 ~ 1 사이 점수
  analysis?: {
    primaryEmotion?: string;
    secondaryEmotions?: string[];
    confidence?: number;
    behaviorSummary?: string;
    reflectionQuestions?: string[];
    encouragementMessage?: string;
  };
}

// 시계열 차트용 데이터 타입
export interface EmotionTimeSeriesData {
  date: string;
  positive: number;
  neutral: number;
  negative: number;
  dominantEmotion: string;
  totalEntries?: number;
  emotionCount?: number;
}

// 분포 차트용 데이터 타입 
export interface EmotionDistributionData {
  emotion: string;
  count: number;
  percentage: number;
  diaryCount?: number;
  diaryPercentage?: number;
  color: string;
}

// 기분 트렌드 분석 결과 타입
export interface MoodTrendAnalysis {
  trend: 'improving' | 'stable' | 'declining';
  changePercent: number;
  positiveRatio: number;
  averageMood: number;
  insight: string;
}

// 감정 색상 매핑
const EMOTION_COLORS: Record<string, string> = {
  // 긍정 감정들
  '기쁨': '#10B981', // emerald-500
  '행복': '#10B981',
  '즐거움': '#10B981',
  '만족': '#10B981',
  
  // 평온/안정 감정들
  '평온': '#06B6D4', // cyan-500
  '안정': '#06B6D4',
  '차분함': '#06B6D4',
  
  // 성찰/사색 감정들
  '성찰': '#8B5CF6', // violet-500
  '사색적인': '#8B5CF6',
  
  // 기대/희망 감정들
  '기대': '#F59E0B', // amber-500
  '희망': '#F59E0B',
  '설렘': '#F59E0B',
  
  // 부정 감정들
  '슬픔': '#3B82F6', // blue-500
  '우울': '#3B82F6',
  '실망': '#3B82F6',
  '아쉬움': '#3B82F6',
  
  '분노': '#EF4444', // red-500
  '짜증': '#EF4444',
  '화남': '#EF4444',
  '불만': '#EF4444',
  
  '불안': '#F97316', // orange-500
  '걱정': '#F97316',
  '긴장': '#F97316',
  '두려움': '#F97316',
  
  // 중성 감정들
  '평범': '#6B7280', // gray-500
  '무덤덤': '#6B7280',
  '보통': '#6B7280',
  
  '피곤': '#64748B', // slate-500
  '지침': '#64748B',
  '스트레스': '#64748B',
  
  // 특별한 감정들
  '감동': '#EC4899', // pink-500
  '놀라움': '#EC4899',
  '경이': '#EC4899',
  
  '감사': '#84CC16', // lime-500
  '사랑': '#84CC16',
  '애정': '#84CC16',
  
  // 활력/에너지 감정들
  '활기': '#EAB308', // yellow-500
  '에너지': '#EAB308',
  '생기': '#EAB308',
  
  // 집중/몰입 감정들
  '집중': '#6366F1', // indigo-500
  '몰입': '#6366F1',
  
  // 창의/영감 감정들
  '창의': '#A855F7', // purple-500
  '영감': '#A855F7'
};

// 기본 색상들
const DEFAULT_COLORS = [
  '#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6',
  '#06B6D4', '#EC4899', '#6B7280', '#64748B', '#84CC16'
];

/**
 * 감정 이름을 정규화 (유사한 감정들을 하나로 통합)
 */
export const normalizeEmotion = (emotion: string): string => {
  const emotionMap: Record<string, string> = {
    // 긍정 감정들
    '기쁨': '기쁨', '행복': '기쁨', '즐거움': '기쁨', '만족': '기쁨',
    '좋음': '기쁨', '신남': '기쁨', '흥분': '기쁨', '환희': '기쁨',
    
    // 평온/안정 감정들
    '평온함': '평온', '평온': '평온', '안정': '평온', '차분함': '평온',
    '고요함': '평온', '편안함': '평온', '여유': '평온',
    
    // 성찰/사색 감정들
    '성찰적인': '성찰', '성찰': '성찰', '사색적인': '성찰', '깊이있는': '성찰',
    '생각에 잠긴': '성찰', '내성적인': '성찰', '철학적인': '성찰',
    
    // 기대/희망 감정들
    '기대감': '기대', '기대': '기대', '희망': '기대', '설렘': '기대',
    '기대되는': '기대', '희망적인': '기대', '낙관적인': '기대',
    
    // 부정 감정들
    '슬픔': '슬픔', '우울': '슬픔', '실망': '슬픔', '아쉬움': '슬픔',
    '상실감': '슬픔', '외로움': '슬픔', '허무함': '슬픔',
    
    '분노': '분노', '화남': '분노', '짜증': '분노', '불만': '분노',
    '억울함': '분노', '답답함': '분노', '화가나는': '분노',
    
    '불안': '불안', '걱정': '불안', '긴장': '불안', '두려움': '불안',
    '초조함': '불안', '부담감': '불안', '스트레스': '불안',
    
    // 중성 감정들
    '평범': '평범', '무덤덤': '평범', '보통': '평범', '그냥': '평범',
    '일상적인': '평범', '특별하지않은': '평범',
    
    '피곤': '피곤', '지침': '피곤', '피로': '피곤', '지친': '피곤',
    
    // 특별한 감정들
    '감동': '감동', '놀라움': '감동', '경이': '감동', '감명': '감동',
    '감사': '감사', '사랑': '감사', '애정': '감사', '고마움': '감사',
    
    // 활력/에너지 감정들
    '활기': '활기', '에너지': '활기', '생기': '활기', '활력': '활기',
    '역동적인': '활기', '활발한': '활기',
    
    // 집중/몰입 감정들
    '집중': '집중', '몰입': '집중', '집중적인': '집중', '몰두': '집중',
    
    // 창의/영감 감정들
    '창의적인': '창의', '영감': '창의', '아이디어': '창의', '상상력': '창의'
  };
  
  return emotionMap[emotion] || emotion;
};

/**
 * 감정 배열을 기반으로 전반적인 기분 분류
 */
export const classifyMood = (emotions: string[]): 'positive' | 'neutral' | 'negative' => {
  const positiveEmotions = [
    '기쁨', '행복', '즐거움', '만족', '평온', '안정', '기대', '희망', 
    '감동', '감사', '사랑', '활기', '에너지', '창의', '영감'
  ];
  const negativeEmotions = [
    '슬픔', '우울', '실망', '분노', '화남', '짜증', '불안', '걱정', 
    '두려움', '피곤', '지침', '스트레스'
  ];
  
  const positiveCount = emotions.filter(e => positiveEmotions.includes(normalizeEmotion(e))).length;
  const negativeCount = emotions.filter(e => negativeEmotions.includes(normalizeEmotion(e))).length;
  
  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
};

/**
 * Supabase에서 AI 분석 데이터를 가져와 감정 데이터로 변환
 */
export const fetchEmotionData = async (
  userId: string, 
  startDate?: Date | null, 
  endDate?: Date
): Promise<EmotionData[]> => {
  try {
    console.log('📊 감정 데이터 조회 시작');
    console.log('📅 날짜 범위:', {
      startDate: startDate?.toISOString().split('T')[0],
      endDate: endDate?.toISOString().split('T')[0],
      isFullRange: startDate === null
    });

    // 날짜를 안전하게 문자열로 변환
    const startDateStr = startDate ? 
      `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}` 
      : null;
    const endDateStr = endDate ? 
      `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}` 
      : null;

    // 일기 데이터 조회
    let diaryQuery = supabase
      .from('diaries')
      .select('id, entry_date, user_id, title')
      .eq('user_id', userId)
      .order('entry_date', { ascending: true });

    // 날짜 범위 필터링
    if (startDate) {
      diaryQuery = diaryQuery.gte('entry_date', startDateStr);
    }
    
    if (endDate) {
      diaryQuery = diaryQuery.lte('entry_date', endDateStr);
    }

    const { data: diaries, error: diaryError } = await diaryQuery;

    if (diaryError) {
      console.error('일기 데이터 가져오기 실패:', diaryError);
      throw diaryError;
    }

    console.log('📊 조회된 일기 데이터:', diaries?.length || 0, '개');

    if (!diaries || diaries.length === 0) {
      console.log('📊 일기 데이터가 없습니다.');
      return [];
    }

    // AI 분석 데이터 가져오기
    const diaryIds = diaries.map(diary => diary.id);
    
    const { data: analyses, error: analysisError } = await supabase
      .from('ai_analyses')
      .select('id, created_at, emotions, behavior_summary, reflection_questions, encouragement_message, diary_id')
      .in('diary_id', diaryIds);

    if (analysisError) {
      console.error('AI 분석 데이터 가져오기 실패:', analysisError);
      throw analysisError;
    }

    console.log('📊 조회된 AI 분석 데이터:', analyses?.length || 0, '개');

    if (!analyses || analyses.length === 0) {
      console.log('📊 AI 분석 데이터가 없습니다.');
      return [];
    }

    // 일기와 AI 분석 데이터 매핑
    const emotionDataList = diaries
      .map(diary => {
        const analysis = analyses.find(a => a.diary_id === diary.id);
        
        if (!analysis) {
          return null;
        }

        try {
          const emotionsData = analysis.emotions as any;
          let emotions: string[] = [];
          
          // 실제 저장된 구조에 맞게 감정 파싱
          if (emotionsData) {
            if (emotionsData.primary) {
              emotions.push(emotionsData.primary);
            }
            if (emotionsData.secondary && Array.isArray(emotionsData.secondary)) {
              emotions.push(...emotionsData.secondary);
            }
            if (emotionsData.descriptions && Array.isArray(emotionsData.descriptions)) {
              emotionsData.descriptions.forEach((desc: any) => {
                if (desc.name && !emotions.includes(desc.name)) {
                  emotions.push(desc.name);
                }
              });
            }
          }
          
          // 감정이 없는 경우 기본값
          if (emotions.length === 0) {
            emotions = ['평범'];
          }
          
          const normalizedEmotions = emotions.map(normalizeEmotion);
          
          // 감정별 점수 계산
          const emotionScores: Record<string, number> = {};
          normalizedEmotions.forEach(emotion => {
            emotionScores[emotion] = (emotionScores[emotion] || 0) + 1;
          });
          
          // 가장 강한 감정 찾기
          const dominantEmotion = Object.entries(emotionScores)
            .sort(([,a], [,b]) => b - a)[0]?.[0] || '평범';
          
          // 성찰 질문 파싱
          let reflectionQuestions: string[] = [];
          try {
            if (typeof analysis.reflection_questions === 'string') {
              reflectionQuestions = JSON.parse(analysis.reflection_questions);
            } else if (Array.isArray(analysis.reflection_questions)) {
              reflectionQuestions = analysis.reflection_questions.filter(q => typeof q === 'string') as string[];
            }
          } catch (e) {
            reflectionQuestions = [];
          }
          
          return {
            id: analysis.id,
            date: diary.entry_date,
            emotions: normalizedEmotions,
            emotionScores,
            dominantEmotion,
            mood: classifyMood(normalizedEmotions),
            sentiment: undefined,
            analysis: {
              primaryEmotion: normalizedEmotions[0],
              secondaryEmotions: normalizedEmotions.slice(1),
              confidence: undefined,
              behaviorSummary: analysis.behavior_summary || '',
              reflectionQuestions,
              encouragementMessage: analysis.encouragement_message || ''
            }
          };
        } catch (parseError) {
          console.error('개별 데이터 파싱 실패:', parseError, analysis);
          return null;
        }
      })
      .filter(item => item !== null) as EmotionData[];

    console.log('✅ 변환된 감정 데이터:', emotionDataList.length, '개');
    return emotionDataList;

  } catch (error) {
    console.error('❌ 감정 데이터 처리 중 오류:', error);
    return [];
  }
};

/**
 * 감정 데이터를 시계열 차트용 데이터로 변환
 */
export const generateTimeSeriesData = (emotionData: EmotionData[]): EmotionTimeSeriesData[] => {
  console.log('📈 시계열 차트 데이터 생성 시작:', emotionData.length, '개 일기');
  
  const groupedByDate = emotionData.reduce((acc, item) => {
    const date = item.date;
    if (!acc[date]) {
      acc[date] = { positive: 0, neutral: 0, negative: 0, total: 0, emotions: [], allEmotions: [] };
    }
    
    acc[date].total += 1;
    acc[date].emotions.push(...item.emotions);
    acc[date].allEmotions.push(item.dominantEmotion);
    
    // 기분별 카운트
    switch (item.mood) {
      case 'positive':
        acc[date].positive += 1;
        break;
      case 'negative':
        acc[date].negative += 1;
        break;
      default:
        acc[date].neutral += 1;
    }
    
    return acc;
  }, {} as Record<string, any>);
  
  const result = Object.entries(groupedByDate)
    .map(([date, data]) => {
      // 해당 날짜의 가장 빈번한 감정 찾기
      const emotionFrequency: Record<string, number> = {};
      data.emotions.forEach((emotion: string) => {
        emotionFrequency[emotion] = (emotionFrequency[emotion] || 0) + 1;
      });
      
      const dominantEmotion = Object.entries(emotionFrequency)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || '평범';
      
      return {
        date,
        positive: Math.round((data.positive / data.total) * 100),
        neutral: Math.round((data.neutral / data.total) * 100),
        negative: Math.round((data.negative / data.total) * 100),
        dominantEmotion,
        totalEntries: data.total,
        emotionCount: Object.keys(emotionFrequency).length
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  
  console.log('📈 생성된 시계열 데이터:', result.length, '개 날짜');
  return result;
};

/**
 * 감정 데이터를 분포 차트용 데이터로 변환
 */
export const generateDistributionData = (emotionData: EmotionData[]): EmotionDistributionData[] => {
  console.log('📊 분포 차트 데이터 생성 시작:', emotionData.length, '개 일기');
  
  const emotionCounts: Record<string, number> = {};
  const emotionSources: Record<string, Set<string>> = {};
  
  // 모든 감정 수집 및 카운트
  emotionData.forEach(item => {
    item.emotions.forEach(emotion => {
      const normalized = normalizeEmotion(emotion);
      emotionCounts[normalized] = (emotionCounts[normalized] || 0) + 1;
      
      // 감정이 나타난 일기 추적
      if (!emotionSources[normalized]) {
        emotionSources[normalized] = new Set();
      }
      emotionSources[normalized].add(item.id);
    });
  });
  
  const totalCount = Object.values(emotionCounts).reduce((sum, count) => sum + count, 0);
  const totalDiaries = emotionData.length;
  
  const result = Object.entries(emotionCounts)
    .map(([emotion, count], index) => ({
      emotion,
      count,
      percentage: Math.round((count / totalCount) * 100),
      diaryCount: emotionSources[emotion]?.size || 0,
      diaryPercentage: Math.round(((emotionSources[emotion]?.size || 0) / totalDiaries) * 100),
      color: EMOTION_COLORS[emotion] || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
    }))
    .sort((a, b) => b.count - a.count);
  
  console.log('📊 생성된 분포 데이터:', result.length, '개 감정');
  return result;
};

/**
 * 기분 트렌드 분석
 */
export const analyzeMoodTrend = (emotionData: EmotionData[]): MoodTrendAnalysis => {
  console.log('📈 기분 트렌드 분석 시작:', emotionData.length, '개 일기');
  
  if (emotionData.length === 0) {
    return {
      trend: 'stable',
      changePercent: 0,
      positiveRatio: 0,
      averageMood: 0,
      insight: '아직 분석할 데이터가 충분하지 않습니다.'
    };
  }
  
  // 날짜순 정렬
  const sortedData = [...emotionData].sort((a, b) => a.date.localeCompare(b.date));
  const totalDays = sortedData.length;
  
  // 데이터를 반으로 나누어 최근과 이전 비교
  const halfPoint = Math.floor(totalDays / 2);
  const recentData = sortedData.slice(halfPoint);
  const previousData = sortedData.slice(0, halfPoint);
  
  // 긍정 비율 계산
  const getPositiveRatio = (data: EmotionData[]) => {
    const positiveCount = data.filter(item => item.mood === 'positive').length;
    return data.length > 0 ? (positiveCount / data.length) * 100 : 0;
  };
  
  const recentPositiveRatio = getPositiveRatio(recentData);
  const previousPositiveRatio = getPositiveRatio(previousData);
  const totalPositiveRatio = getPositiveRatio(emotionData);
  
  // 트렌드 계산
  const changePercent = recentPositiveRatio - previousPositiveRatio;
  let trend: 'improving' | 'stable' | 'declining' = 'stable';
  
  if (changePercent > 10) trend = 'improving';
  else if (changePercent < -10) trend = 'declining';
  
  // 평균 기분 점수 계산
  const averageMood = emotionData.reduce((sum, item) => {
    switch (item.mood) {
      case 'positive': return sum + 1;
      case 'negative': return sum - 1;
      default: return sum;
    }
  }, 0) / emotionData.length;
  
  // 감정 다양성 계산
  const allEmotions = new Set();
  emotionData.forEach(item => {
    item.emotions.forEach(emotion => allEmotions.add(normalizeEmotion(emotion)));
  });
  const emotionDiversity = allEmotions.size;
  
  // 인사이트 생성
  let insight = '';
  if (emotionData.length === 1) {
    insight = `첫 번째 일기를 분석했어요! 앞으로 더 많은 일기를 작성하시면 감정 패턴을 파악할 수 있습니다.`;
  } else if (trend === 'improving') {
    insight = `기분이 좋아지고 있어요! 최근 긍정적인 감정이 ${Math.round(changePercent)}% 증가했습니다. ${emotionDiversity}가지 다양한 감정을 경험하고 계시네요.`;
  } else if (trend === 'declining') {
    insight = `최근 조금 힘든 시기를 보내고 계시는군요. 긍정적인 감정이 ${Math.round(Math.abs(changePercent))}% 감소했지만, ${emotionDiversity}가지 감정을 통해 자신을 잘 이해하고 계십니다.`;
  } else {
    insight = `전반적으로 안정적인 감정 상태를 유지하고 계시네요. ${emotionDiversity}가지 감정을 균형있게 경험하고 있습니다.`;
  }
  
  return {
    trend,
    changePercent: Math.round(changePercent),
    positiveRatio: Math.round(totalPositiveRatio),
    averageMood: Math.round(averageMood * 100) / 100,
    insight
  };
};
