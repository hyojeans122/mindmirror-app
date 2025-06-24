// AI 분석 결과 데이터베이스 저장 및 조회 서비스
// AI 분석 후 결과를 Supabase에 영구 저장하고 과거 분석 결과를 조회하는 핵심 서비스

import { supabase } from './supabase';

// AI 분석 결과 타입 (웹 버전과 동일)
export interface AIAnalysisResult {
  emotions: Array<{
    name: string;
    description: string;
    intensity?: number;
  }>;
  summary: string;
  reflection?: string;
  reflectionQuestions?: string[];
  encouragement?: string;
  advice?: string;
  keywords?: string[];
}

// 감정 데이터 타입 정의
interface EmotionData {
  primary: string;
  secondary: string[];
  descriptions: Array<{
    name: string;
    description: string;
  }>;
}

// 데이터베이스 저장용 AI 분석 결과 타입
export interface AIAnalysisRecord {
  id: string;
  diary_id: string;
  user_id: string;
  emotions: EmotionData;
  behavior_summary: string;
  reflection_questions: string[];
  encouragement_message: string;
  ai_model_used: string;
  created_at: string;
}

/**
 * AI 분석 결과를 데이터베이스에 저장
 * @param diaryId 일기 ID
 * @param analysisResult AI 분석 결과
 * @param userId 사용자 ID
 * @returns 저장된 분석 결과 ID
 */
export const saveAIAnalysis = async (
  diaryId: string,
  analysisResult: AIAnalysisResult,
  userId: string
): Promise<string> => {
  try {
    console.log('💾 AI 분석 결과 저장 시작:', diaryId);

    // 기존 분석 결과가 있는지 확인
    const { data: existingAnalysis } = await supabase
      .from('ai_analyses')
      .select('id')
      .eq('diary_id', diaryId)
      .single();

    // AIAnalysisResult를 데이터베이스 형태로 변환
    const emotionsData: EmotionData = {
      primary: analysisResult.emotions[0]?.name || '평온',
      secondary: analysisResult.emotions.slice(1).map(e => e.name),
      descriptions: analysisResult.emotions
    };

    const reflectionQuestions = analysisResult.reflectionQuestions 
      ? [analysisResult.reflection || '', ...analysisResult.reflectionQuestions]
      : [analysisResult.reflection || ''];

    let result;
    
    if (existingAnalysis) {
      // 기존 분석 결과 업데이트
      const { data, error } = await supabase
        .from('ai_analyses')
        .update({
          emotions: emotionsData as any,
          behavior_summary: analysisResult.summary,
          reflection_questions: reflectionQuestions as any,
          encouragement_message: analysisResult.encouragement || '',
          ai_model_used: 'gpt-3.5-turbo'
        })
        .eq('diary_id', diaryId)
        .select('id')
        .single();
      
      if (error) throw error;
      result = data;
    } else {
      // 새로운 분석 결과 저장
      const { data, error } = await supabase
        .from('ai_analyses')
        .insert({
          diary_id: diaryId,
          user_id: userId,
          emotions: emotionsData as any,
          behavior_summary: analysisResult.summary,
          reflection_questions: reflectionQuestions as any,
          encouragement_message: analysisResult.encouragement || '',
          ai_model_used: 'gpt-3.5-turbo'
        })
        .select('id')
        .single();
      
      if (error) throw error;
      result = data;
    }

    console.log('✅ AI 분석 결과 저장 완료');
    return result.id;
  } catch (error) {
    console.error('AI 분석 결과 저장 실패:', error);
    throw error;
  }
};

/**
 * 특정 일기의 AI 분석 결과 조회
 * @param diaryId 일기 ID
 * @returns AI 분석 결과와 분석 ID 또는 null
 */
export const getAIAnalysisByDiaryId = async (diaryId: string): Promise<{ result: AIAnalysisResult; analysisId: string } | null> => {
  try {
    console.log('🔍 AI 분석 결과 조회:', diaryId);

    const { data, error } = await supabase
      .from('ai_analyses')
      .select('*')
      .eq('diary_id', diaryId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // 분석 결과가 없는 경우
        console.log('📭 해당 일기의 AI 분석 결과가 없습니다');
        return null;
      }
      throw error;
    }

    // JSON 타입 안전하게 처리
    const emotions = data.emotions as unknown as EmotionData;
    const reflectionQuestions = data.reflection_questions as unknown as string[];

    // 데이터베이스 형태를 AIAnalysisResult로 변환
    const analysisResult: AIAnalysisResult = {
      emotions: emotions.descriptions || [
        {
          name: emotions.primary || '평온',
          description: '감정 분석 결과입니다.',
          intensity: 50
        }
      ],
      summary: data.behavior_summary,
      reflection: reflectionQuestions[0] || '오늘 하루를 돌아보며 어떤 점이 가장 기억에 남나요?',
      reflectionQuestions: reflectionQuestions.length > 1 ? reflectionQuestions.slice(1) : undefined,
      encouragement: data.encouragement_message
    };

    console.log('✅ AI 분석 결과 조회 완료');
    return {
      result: analysisResult,
      analysisId: data.id
    };

  } catch (error) {
    console.error('❌ AI 분석 결과 조회 실패:', error);
    return null;
  }
};

/**
 * AI 분석 결과 삭제
 * @param analysisId 분석 결과 ID
 * @returns 삭제 성공 여부
 */
export const deleteAIAnalysis = async (analysisId: string): Promise<boolean> => {
  try {
    console.log('🗑️ AI 분석 결과 삭제:', analysisId);

    const { error } = await supabase
      .from('ai_analyses')
      .delete()
      .eq('id', analysisId);

    if (error) throw error;

    console.log('✅ AI 분석 결과 삭제 완료');
    return true;

  } catch (error) {
    console.error('❌ AI 분석 결과 삭제 실패:', error);
    return false;
  }
};
