// MindMirror Mobile - AI 분석 서비스
// 웹 MVP의 OpenAI 통합을 React Native에 이식

import Constants from 'expo-constants';

// AI 분석 결과 타입 정의
export interface EmotionData {
  name: string;
  description: string;
}

export interface AIAnalysisResult {
  emotions: EmotionData[];
  summary: string;
  reflection: string;
  reflectionQuestions?: string[];
  encouragement: string;
}

interface OpenAIResponse {
  emotions: string[];
  emotionDescription: string;
  behaviorSummary: string;
  reflectionQuestions: string[];
  encouragementMessage: string;
}

interface OpenAIApiResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// 환경 변수에서 API 키 가져오기 (플랫폼별 처리)
const getOpenAIAPIKey = (): string | null => {
  // 디버깅을 위한 로그
  if (__DEV__) {
    console.log('🔍 [AI] 환경 변수 확인:', {
      isWeb: typeof window !== 'undefined',
      hasProcessEnv: !!process.env,
      EXPO_PUBLIC: process.env.EXPO_PUBLIC_OPENAI_API_KEY ? '설정됨' : '없음',
      REACT_APP: process.env.REACT_APP_OPENAI_API_KEY ? '설정됨' : '없음',
      Constants: !!Constants.expoConfig,
    });
  }

  // 웹 환경에서는 process.env 사용
  if (typeof window !== 'undefined') {
    const webKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY || 
                   process.env.REACT_APP_OPENAI_API_KEY ||
                   // 웹팩 DefinePlugin으로 주입된 환경 변수도 확인
                   (window as any).__ENV__?.OPENAI_API_KEY ||
                   null;
    
    if (__DEV__) {
      console.log('🌐 [AI] 웹 환경 API 키:', webKey ? '찾음' : '없음');
    }
    
    return webKey;
  }
  
  // 모바일 환경에서는 Constants 사용
  const mobileKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_OPENAI_API_KEY || 
                    Constants.manifest?.extra?.EXPO_PUBLIC_OPENAI_API_KEY ||
                    process.env.EXPO_PUBLIC_OPENAI_API_KEY ||
                    null;
  
  if (__DEV__) {
    console.log('📱 [AI] 모바일 환경 API 키:', mobileKey ? '찾음' : '없음');
  }
  
  return mobileKey;
};

const OPENAI_API_KEY = getOpenAIAPIKey();

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// 로깅 함수
const aiLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    console[level](`🤖 [AI] ${message}`, data);
  }
};

/**
 * 일기 분석 프롬프트 생성
 */
const createAnalysisPrompt = (diaryContent: string): string => {
  return `다음 일기를 분석해서 JSON 형태로 응답해주세요. 한국어로 답변하고, 친근하고 따뜻한 톤으로 작성해주세요.

일기 내용:
"${diaryContent}"

다음 형식으로 JSON 응답해주세요:
{
  "emotions": ["감정1", "감정2", "감정3"],
  "emotionDescription": "감정에 대한 따뜻한 설명 (2-3문장)",
  "behaviorSummary": "오늘 하루 행동과 경험에 대한 요약 (2-3문장)",
  "reflectionQuestions": [
    "성찰을 돕는 질문 1 (성장 관점)",
    "성찰을 돕는 질문 2 (감정 이해)",
    "성찰을 돕는 질문 3 (미래 계획)",
    "성찰을 돕는 질문 4 (감사 표현)",
    "성찰을 돕는 질문 5 (관계 성찰)"
  ],
  "encouragementMessage": "개인화된 따뜻하고 격려하는 메시지 (2-3문장)"
}

감정은 구체적이고 미묘한 감정을 포함해주세요 (예: 뿌듯함, 아쉬움, 설렘, 안도감 등).
성찰 질문은 다음 관점에서 각각 1개씩 만들어주세요:
1. 성장 관점: 오늘의 경험에서 배운 점이나 성장한 부분
2. 감정 이해: 느낀 감정의 원인이나 의미 탐구
3. 미래 계획: 오늘의 경험을 바탕으로 한 앞으로의 계획
4. 감사 표현: 오늘 감사했던 것들이나 긍정적 측면
5. 관계 성찰: 타인과의 관계나 소통에 대한 생각

격려 메시지는 일기 내용의 구체적인 상황과 감정을 언급하여 개인화된 메시지로 작성해주세요.`;
};

/**
 * OpenAI API 호출
 */
const callOpenAIAPI = async (diaryContent: string): Promise<OpenAIResponse> => {
  if (!OPENAI_API_KEY) {
    aiLog('error', 'OpenAI API 키가 설정되지 않음 - 기본 분석으로 대체');
    // API 키가 없으면 기본 분석으로 폴백
    throw new Error('FALLBACK_TO_DEFAULT');
  }

  const prompt = createAnalysisPrompt(diaryContent);
  
  aiLog('info', 'OpenAI API 호출 시작', { keyExists: !!OPENAI_API_KEY });

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: '당신은 감정 분석과 심리 상담에 특화된 AI 어시스턴트입니다. 사용자의 일기를 분석하여 따뜻하고 격려적인 피드백을 제공합니다.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      aiLog('error', 'OpenAI API 에러', { 
        status: response.status, 
        statusText: response.statusText,
        error: errorData 
      });
      throw new Error(`OpenAI API 호출 실패: ${response.status} ${response.statusText}`);
    }

    const data: OpenAIApiResponse = await response.json();
    
    if (!data.choices || data.choices.length === 0) {
      aiLog('error', 'OpenAI API 응답 비어있음', data);
      throw new Error('OpenAI API 응답이 비어있습니다');
    }

    const content = data.choices[0].message.content;
    
    try {
      const parsedResult = JSON.parse(content);
      aiLog('info', 'OpenAI API 호출 성공');
      return parsedResult;
    } catch (parseError) {
      aiLog('error', 'JSON 파싱 실패', { content, parseError });
      throw new Error('AI 응답을 파싱할 수 없습니다');
    }
  } catch (error: any) {
    aiLog('error', 'OpenAI API 호출 예외', error);
    throw error;
  }
};

/**
 * 기본 분석 결과 생성 (OpenAI 실패 시 사용) - 웹에서도 작동하는 강화된 키워드 분석
 */
const getDefaultAnalysisResult = (text: string): OpenAIResponse => {
  const textLength = text.length;
  const lowerText = text.toLowerCase();
  
  // 감정 키워드 매핑 (더 풍부한 감정 분석)
  const emotionKeywords = {
    happy: ["행복", "좋았", "기뻤", "즐거", "웃었", "만족", "뿌듯", "신나", "기분좋", "감사"],
    sad: ["힘들", "슬프", "우울", "아쉬", "실망", "눈물", "서러", "쓸쓸", "외로", "그리워"],
    angry: ["화가", "짜증", "분노", "답답", "열받", "속상", "빡쳐", "억울", "불만", "스트레스"],
    anxious: ["걱정", "불안", "초조", "조급", "떨려", "긴장", "두려", "무서", "겁나", "혼란"],
    peaceful: ["평온", "차분", "안정", "여유", "편안", "고요", "잔잔", "순수", "맑은"],
    excited: ["설레", "기대", "흥미", "호기심", "새로", "변화", "도전", "모험"],
    tired: ["피곤", "지쳐", "힘빠", "나른", "졸려", "무기력", "번아웃"],
    grateful: ["고마", "감사", "다행", "운좋", "복받", "축복"]
  };
  
  let emotions = ["평온", "성찰적"];
  let emotionDescription = "일기를 통해 자신의 마음을 들여다보는 시간을 가지고 계시는군요.";
  let encouragementMessage = "일기를 쓰는 것만으로도 자신을 돌아보는 소중한 시간을 가지고 계시는 거예요.";
  
  // 감정 점수 계산
  const emotionScores = {
    happy: 0, sad: 0, angry: 0, anxious: 0, 
    peaceful: 0, excited: 0, tired: 0, grateful: 0
  };
  
  // 키워드 기반 감정 분석
  Object.entries(emotionKeywords).forEach(([emotion, keywords]) => {
    keywords.forEach(keyword => {
      if (lowerText.includes(keyword)) {
        emotionScores[emotion] += 1;
      }
    });
  });
  
  // 가장 높은 점수의 감정 찾기
  const topEmotion = Object.entries(emotionScores)
    .sort(([,a], [,b]) => b - a)[0];
  
  // 감정별 맞춤 응답
  if (topEmotion[1] > 0) {
    switch (topEmotion[0]) {
      case 'happy':
        emotions = ["행복", "만족", "감사"];
        emotionDescription = "긍정적이고 밝은 에너지가 느껴집니다. 행복한 순간들을 소중히 여기는 마음이 아름다워요.";
        encouragementMessage = "이런 행복한 순간들이 계속 이어지길 바라며, 지금의 긍정적인 마음가짐을 소중히 간직하세요.";
        break;
      case 'sad':
        emotions = ["슬픔", "위로받고싶음", "회복중"];
        emotionDescription = "마음이 무거우시군요. 슬픈 감정도 자연스러운 과정이며, 이 또한 지나갈 것입니다.";
        encouragementMessage = "힘든 시간이지만 이렇게 자신의 감정을 들여다보는 것만으로도 회복의 첫걸음이에요. 천천히, 자신을 돌보세요.";
        break;
      case 'angry':
        emotions = ["스트레스", "답답함", "해소필요"];
        emotionDescription = "마음속 스트레스와 답답함이 느껴집니다. 이런 감정들을 표현하는 것도 중요해요.";
        encouragementMessage = "스트레스를 인식하고 표현하는 것은 건강한 대처 방식입니다. 자신만의 해소 방법을 찾아보세요.";
        break;
      case 'anxious':
        emotions = ["불안", "걱정", "안정필요"];
        emotionDescription = "마음이 불안하고 걱정이 많으신 것 같아요. 이런 감정도 충분히 이해할 수 있어요.";
        encouragementMessage = "불안한 마음도 자연스러운 감정입니다. 깊게 숨을 쉬고, 지금 이 순간에 집중해보세요.";
        break;
      case 'grateful':
        emotions = ["감사", "만족", "행복"];
        emotionDescription = "감사하는 마음이 느껴집니다. 일상의 작은 것들에서도 감사를 찾는 마음이 아름다워요.";
        encouragementMessage = "감사하는 마음을 가진 당신이 정말 멋있어요. 이런 긍정적인 시각이 더 많은 행복을 가져다줄 거예요.";
        break;
      default:
        // 기본값 유지
    }
  }

  // 맞춤형 성찰 질문 생성
  const reflectionQuestions = [
    "오늘 하루 중 가장 기억에 남는 순간은 무엇인가요?",
    "지금 느끼고 있는 감정의 원인은 무엇일까요?",
    "내일은 오늘과 어떻게 다르게 보내고 싶나요?",
    "오늘 하루 중 감사했던 작은 것들이 있다면 무엇인가요?",
    "주변 사람들과의 관계에서 느낀 점이 있나요?"
  ];

  // 감정별 맞춤 질문 추가
  if (topEmotion[1] > 0) {
    switch (topEmotion[0]) {
      case 'happy':
        reflectionQuestions[1] = "이 행복한 감정을 더 오래 유지하려면 어떻게 해야 할까요?";
        break;
      case 'sad':
        reflectionQuestions[1] = "이 슬픈 감정을 통해 무엇을 배울 수 있을까요?";
        break;
      case 'angry':
        reflectionQuestions[1] = "이 스트레스의 근본 원인은 무엇이며, 어떻게 해결할 수 있을까요?";
        break;
      case 'anxious':
        reflectionQuestions[1] = "불안한 마음을 달래기 위해 지금 당장 할 수 있는 일은 무엇일까요?";
        break;
    }
  }

  return {
    emotions,
    emotionDescription,
    behaviorSummary: textLength > 100 
      ? "오늘 하루 다양한 경험과 생각들을 풍부하게 기록해주셨네요. 자신의 일상을 세심하게 관찰하고 계시는 모습이 인상적입니다."
      : "간단하지만 진솔한 마음을 담아 일기를 써주셨네요. 짧은 글 속에도 진정성이 느껴집니다.",
    reflectionQuestions,
    encouragementMessage
  };
};

/**
 * 분석 결과 유효성 검증
 */
const validateAnalysisResult = (result: any): boolean => {
  return (
    result &&
    Array.isArray(result.emotions) &&
    typeof result.emotionDescription === 'string' &&
    typeof result.behaviorSummary === 'string' &&
    Array.isArray(result.reflectionQuestions) &&
    typeof result.encouragementMessage === 'string'
  );
};

/**
 * OpenAI 응답을 AIAnalysisResult 형태로 변환
 */
const convertToAIAnalysisResult = (openaiResult: OpenAIResponse): AIAnalysisResult => {
  const emotions = openaiResult.emotions.slice(0, 3).map((emotion, index) => ({
    name: emotion,
    description: index === 0 
      ? openaiResult.emotionDescription 
      : `${emotion}의 감정을 느끼고 계시는군요.`
  }));

  // 감정이 부족하면 기본 감정 추가
  if (emotions.length === 0) {
    emotions.push({
      name: "평온",
      description: "일상에서 느끼는 안정적인 감정 상태를 보이고 있습니다."
    });
  }

  return {
    emotions,
    summary: openaiResult.behaviorSummary,
    reflection: openaiResult.reflectionQuestions[0] || "오늘 하루를 돌아보며 어떤 점이 가장 기억에 남나요?",
    reflectionQuestions: openaiResult.reflectionQuestions.length > 1 ? openaiResult.reflectionQuestions : undefined,
    encouragement: openaiResult.encouragementMessage,
  };
};

/**
 * 메인 분석 함수 - 일기 텍스트를 분석하여 AI 결과 반환
 * @param text 분석할 일기 텍스트
 * @param diaryId 일기 ID (분석 결과 저장용, 선택적)
 * @param userId 사용자 ID (분석 결과 저장용, 선택적)
 * @returns AI 분석 결과
 */
export const analyzeJournal = async (
  text: string, 
  diaryId?: string, 
  userId?: string
): Promise<AIAnalysisResult> => {
  try {
    if (!text || text.trim().length === 0) {
      throw new Error('분석할 텍스트가 없습니다.');
    }

    aiLog('info', '일기 분석 시작', { textLength: text.length });

    // OpenAI API 호출 시도
    const openaiResult = await callOpenAIAPI(text);
    
    // 응답 유효성 검증
    if (!validateAnalysisResult(openaiResult)) {
      aiLog('warn', 'AI 응답 유효성 검증 실패, 기본 결과 사용');
      const defaultResult = getDefaultAnalysisResult(text);
      const analysisResult = convertToAIAnalysisResult(defaultResult);
      
      // 데이터베이스에 저장 (diaryId와 userId가 있는 경우)
      if (diaryId && userId) {
        try {
          const { saveAIAnalysis } = await import('./aiAnalysisService');
          await saveAIAnalysis(diaryId, analysisResult, userId);
          
          // 일기의 is_analyzed 필드를 true로 업데이트
          const { supabase } = await import('./supabase');
          await supabase
            .from('diaries')
            .update({ is_analyzed: true })
            .eq('id', diaryId);
          
          aiLog('info', '기본 분석 결과 저장 완료');
        } catch (saveError) {
          aiLog('warn', '분석 결과 저장 실패, 분석 결과는 반환', saveError);
          // 저장 실패해도 분석 결과는 반환
        }
      }
      
      return analysisResult;
    }
    
    const analysisResult = convertToAIAnalysisResult(openaiResult);
    aiLog('info', '일기 분석 완료 (AI)');
    
    // 데이터베이스에 저장 (diaryId와 userId가 있는 경우)
    if (diaryId && userId) {
      try {
        const { saveAIAnalysis } = await import('./aiAnalysisService');
        await saveAIAnalysis(diaryId, analysisResult, userId);
        
        // 일기의 is_analyzed 필드를 true로 업데이트
        const { supabase } = await import('./supabase');
        await supabase
          .from('diaries')
          .update({ is_analyzed: true })
          .eq('id', diaryId);
        
        aiLog('info', 'AI 분석 결과 저장 완료');
      } catch (saveError) {
        aiLog('warn', '분석 결과 저장 실패, 분석 결과는 반환', saveError);
        // 저장 실패해도 분석 결과는 반환
      }
    }
    
    return analysisResult;
    
  } catch (error: any) {
    aiLog('error', 'AI 분석 실패, 기본 분석 사용', error);
    
    // OpenAI 실패 시 기본 분석 결과 제공
    const defaultResult = getDefaultAnalysisResult(text);
    const analysisResult = convertToAIAnalysisResult(defaultResult);
    
    // 데이터베이스에 저장 (diaryId와 userId가 있는 경우)
    if (diaryId && userId) {
      try {
        const { saveAIAnalysis } = await import('./aiAnalysisService');
        await saveAIAnalysis(diaryId, analysisResult, userId);
        
        // 일기의 is_analyzed 필드를 true로 업데이트
        const { supabase } = await import('./supabase');
        await supabase
          .from('diaries')
          .update({ is_analyzed: true })
          .eq('id', diaryId);
        
        aiLog('info', '기본 분석 결과 저장 완료');
      } catch (saveError) {
        aiLog('warn', '분석 결과 저장 실패, 분석 결과는 반환', saveError);
        // 저장 실패해도 분석 결과는 반환
      }
    }
    
    aiLog('info', '일기 분석 완료 (기본)');
    return analysisResult;
  }
};

/**
 * AI 분석 가능 여부 확인
 */
export const isAIAnalysisAvailable = (): boolean => {
  const available = !!OPENAI_API_KEY;
  aiLog('info', 'AI 분석 가능 여부 확인', { 
    available, 
    keyLength: OPENAI_API_KEY ? OPENAI_API_KEY.length : 0,
    isWeb: typeof window !== 'undefined'
  });
  return available;
};

/**
 * API 키 설정 상태 확인
 */
export const getAIServiceStatus = () => {
  const status = {
    isConfigured: !!OPENAI_API_KEY,
    service: 'OpenAI GPT-3.5-turbo',
    keyLength: OPENAI_API_KEY ? OPENAI_API_KEY.length : 0,
    platform: typeof window !== 'undefined' ? 'web' : 'mobile',
    envVars: {
      EXPO_PUBLIC_OPENAI_API_KEY: !!process.env.EXPO_PUBLIC_OPENAI_API_KEY,
      REACT_APP_OPENAI_API_KEY: !!(typeof window !== 'undefined' && process.env.REACT_APP_OPENAI_API_KEY)
    }
  };
  
  aiLog('info', 'AI 서비스 상태', status);
  return status;
};
