// MindMirror Mobile - 일기 서비스
// 웹 MVP의 일기 CRUD 로직을 React Native에 이식

import { supabase } from './supabase';

// 타입 정의 (웹 MVP와 동일)
export interface DiaryRow {
  id: string;
  user_id: string;
  title: string;
  content: string;
  entry_date: string;
  created_at: string;
  updated_at: string;
  is_analyzed?: boolean;
}

export interface CreateDiaryData {
  title: string;
  content: string;
  entry_date: string; // YYYY-MM-DD 형식
}

export interface UpdateDiaryData {
  title?: string;
  content?: string;
}

// 보안 로깅 함수
const diaryLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    console[level](`📔 [DIARY] ${message}`, data);
  }
};

/**
 * 사용자 인증 및 프로필 검증을 수행합니다
 * Foreign key constraint 오류 방지를 위한 공통 검증 함수
 */
const validateUserWithProfile = async () => {
  // 사용자 인증 확인
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError) {
    diaryLog('error', '사용자 인증 에러', authError);
    throw new Error(`인증 실패: ${authError.message}`);
  }

  if (!user) {
    diaryLog('error', '사용자가 null');
    throw new Error('사용자 인증이 필요합니다.');
  }

  // 프로필 존재 여부 검증
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('id', user.id)
    .single();

  if (profileError) {
    diaryLog('error', '프로필 조회 오류', {
      code: profileError.code,
      message: profileError.message,
      details: profileError.details
    });
    
    // PGRST116: 결과가 없음 (프로필이 존재하지 않음)
    if (profileError.code === 'PGRST116') {
      throw new Error('프로필을 찾을 수 없습니다. 프로필 설정을 완료해주세요.');
    }
    
    throw new Error(`프로필 확인 실패: ${profileError.message}`);
  }

  if (!profile) {
    diaryLog('error', '프로필이 존재하지 않음', { userId: user.id });
    throw new Error('프로필을 찾을 수 없습니다. 프로필 설정을 완료해주세요.');
  }

  diaryLog('info', '사용자 및 프로필 검증 완료', { 
    userId: user.id,
    email: user.email,
    profileId: profile.id,
    profileEmail: profile.email,
    fullName: profile.full_name 
  });

  return { user, profile };
};

/**
 * 새로운 일기를 생성합니다
 */
export const createDiary = async (diaryData: CreateDiaryData): Promise<DiaryRow> => {
  try {
    diaryLog('info', '일기 생성 시작 - 사용자 및 프로필 검증');
    
    // 🚨 사용자 인증 및 프로필 검증 - Foreign key constraint 방지
    const { user, profile } = await validateUserWithProfile();

    if (!diaryData.title || !diaryData.content) {
      diaryLog('error', '필수 데이터 누락', diaryData);
      throw new Error('제목과 내용을 모두 입력해주세요.');
    }

    const insertData = {
      user_id: user.id,
      title: diaryData.title.trim(),
      content: diaryData.content.trim(),
      entry_date: diaryData.entry_date || new Date().toISOString().split('T')[0],
    };

    diaryLog('info', '일기 생성 데이터 준비 완료', { 
      title: insertData.title,
      entry_date: insertData.entry_date,
      contentLength: insertData.content.length 
    });

    const { data, error } = await supabase
      .from('diaries')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      diaryLog('error', 'Supabase INSERT 에러', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });
      throw new Error(`일기 저장 실패: ${error.message}`);
    }

    if (!data) {
      diaryLog('error', 'INSERT 성공했지만 데이터가 null');
      throw new Error('일기가 저장되었지만 데이터를 확인할 수 없습니다.');
    }

    diaryLog('info', '일기 생성 완전 성공', { id: data.id, title: data.title });
    return data;
  } catch (error: any) {
    diaryLog('error', '일기 생성 최종 실패', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    throw error;
  }
};

/**
 * 특정 날짜의 모든 일기를 조회합니다
 */
export const getDiariesByDate = async (date: string): Promise<DiaryRow[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '날짜별 일기 조회', { date });

    const { data, error } = await supabase
      .from('diaries')
      .select('*')
      .eq('user_id', user.id)
      .eq('entry_date', date)
      .order('created_at', { ascending: false });

    if (error) {
      diaryLog('error', '일기 조회 오류', error);
      throw new Error(`일기 조회에 실패했습니다: ${error.message}`);
    }

    diaryLog('info', '날짜별 일기 조회 성공', { count: data?.length || 0 });
    return data || [];
  } catch (error: any) {
    diaryLog('error', '날짜별 일기 조회 실패', error);
    throw error;
  }
};

/**
 * 사용자의 일기 목록을 조회합니다 (페이지네이션 지원)
 */
export const getDiaries = async (limit: number = 10, offset: number = 0) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '일기 목록 조회', { limit, offset });

    // AI 분석 상태를 포함한 일기 목록 조회
    const { data, error } = await supabase
      .from('diaries')
      .select(`
        *,
        ai_analyses!left(id)
      `)
      .eq('user_id', user.id)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      diaryLog('error', '일기 목록 조회 오류', error);
      throw new Error('일기 목록을 불러오는데 실패했습니다.');
    }

    if (!data) {
      return [];
    }

    // 클라이언트 사이드 정렬 (최신 순)
    const sortedData = data.sort((a, b) => {
      const dateCompare = new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime();
      if (dateCompare !== 0) return dateCompare;

      const bTime = new Date(b.created_at).getTime();
      const aTime = new Date(a.created_at).getTime();
      return bTime - aTime;
    });

    // AI 분석 상태 추가
    const enhancedData = sortedData.map(diary => ({
      ...diary,
      is_analyzed: diary.ai_analyses && diary.ai_analyses.length > 0
    }));

    diaryLog('info', '일기 목록 조회 성공', { count: enhancedData.length });
    return enhancedData;
  } catch (error: any) {
    diaryLog('error', '일기 목록 조회 실패', error);
    throw error;
  }
};

/**
 * 특정 ID의 일기를 조회합니다
 */
export const getDiaryById = async (id: string): Promise<DiaryRow | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '일기 상세 조회', { id });

    const { data, error } = await supabase
      .from('diaries')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        diaryLog('info', '일기를 찾을 수 없음', { id });
        return null;
      }
      diaryLog('error', '일기 조회 오류', error);
      throw new Error(`일기 조회에 실패했습니다: ${error.message}`);
    }

    diaryLog('info', '일기 상세 조회 성공', { id });
    return data;
  } catch (error: any) {
    diaryLog('error', '일기 상세 조회 실패', error);
    throw error;
  }
};

/**
 * 일기를 수정합니다
 */
export const updateDiary = async (id: string, updateData: UpdateDiaryData): Promise<DiaryRow> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    // 데이터 정제
    const cleanedData: UpdateDiaryData = {};
    if (updateData.title !== undefined) {
      cleanedData.title = updateData.title.trim();
    }
    if (updateData.content !== undefined) {
      cleanedData.content = updateData.content.trim();
    }

    diaryLog('info', '일기 수정 시작', { id, fields: Object.keys(cleanedData) });

    const { data, error } = await supabase
      .from('diaries')
      .update(cleanedData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      diaryLog('error', '일기 수정 오류', error);
      throw new Error(`일기 수정에 실패했습니다: ${error.message}`);
    }

    diaryLog('info', '일기 수정 성공', { id });
    return data;
  } catch (error: any) {
    diaryLog('error', '일기 수정 실패', error);
    throw error;
  }
};

/**
 * 일기를 삭제합니다
 */
export const deleteDiary = async (id: string): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '일기 삭제 시작', { id });

    const { error } = await supabase
      .from('diaries')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      diaryLog('error', '일기 삭제 오류', error);
      throw new Error(`일기 삭제에 실패했습니다: ${error.message}`);
    }

    diaryLog('info', '일기 삭제 성공', { id });
  } catch (error: any) {
    diaryLog('error', '일기 삭제 실패', error);
    throw error;
  }
};

/**
 * 날짜 범위로 일기를 조회합니다
 */
export const getDiariesByDateRange = async (
  startDate: string, 
  endDate: string
): Promise<DiaryRow[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '날짜 범위 일기 조회', { startDate, endDate });

    const { data, error } = await supabase
      .from('diaries')
      .select('*')
      .eq('user_id', user.id)
      .gte('entry_date', startDate)
      .lte('entry_date', endDate)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      diaryLog('error', '날짜 범위 일기 조회 오류', error);
      throw new Error(`일기 조회에 실패했습니다: ${error.message}`);
    }

    if (!data) {
      return [];
    }

    // 클라이언트 사이드 정렬
    const sortedData = data.sort((a, b) => {
      const dateCompare = new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime();
      if (dateCompare !== 0) return dateCompare;

      const bTime = new Date(b.created_at).getTime();
      const aTime = new Date(a.created_at).getTime();
      return bTime - aTime;
    });

    diaryLog('info', '날짜 범위 일기 조회 성공', { count: sortedData.length });
    return sortedData;
  } catch (error: any) {
    diaryLog('error', '날짜 범위 일기 조회 실패', error);
    throw error;
  }
};

/**
 * 특정 날짜의 첫 번째 일기를 조회합니다 (하위 호환성)
 */
export const getDiaryByDate = async (date: string): Promise<DiaryRow | null> => {
  try {
    const diaries = await getDiariesByDate(date);
    return diaries.length > 0 ? diaries[0] : null;
  } catch (error: any) {
    diaryLog('error', '단일 일기 조회 실패', error);
    throw error;
  }
};

/**
 * 일기 통계 조회 (분석용)
 */
export const getDiaryStats = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('로그인이 필요합니다');
    }

    diaryLog('info', '일기 통계 조회 시작');

    // 전체 일기 수
    const { count: totalCount, error: countError } = await supabase
      .from('diaries')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (countError) {
      throw countError;
    }

    // 이번 달 일기 수
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const { count: monthlyCount, error: monthlyError } = await supabase
      .from('diaries')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('entry_date', `${currentMonth}-01`)
      .lt('entry_date', `${currentMonth}-32`);

    if (monthlyError) {
      throw monthlyError;
    }

    const stats = {
      totalDiaries: totalCount || 0,
      monthlyDiaries: monthlyCount || 0,
    };

    diaryLog('info', '일기 통계 조회 성공', stats);
    return stats;
  } catch (error: any) {
    diaryLog('error', '일기 통계 조회 실패', error);
    throw error;
  }
};
