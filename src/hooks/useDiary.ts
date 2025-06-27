// MindMirror - 일기 관리 커스텀 훅
// React Query를 활용한 일기 CRUD 작업

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { 
  getDiaries, 
  getDiary, 
  createDiary, 
  updateDiary, 
  deleteDiary 
} from '../services/diary';
import { useAuth } from '../contexts/AuthContext';

// 일기 목록 조회 훅
export const useDiaries = (filters?: any) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['diaries', user?.id, filters],
    queryFn: () => getDiaries(filters),
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5분
    cacheTime: 1000 * 60 * 30, // 30분
    retry: 2,
  });
};

// 무한 스크롤 일기 목록 조회 훅
export const useInfiniteDiaries = (pageSize: number = 20) => {
  const { user } = useAuth();
  
  return useInfiniteQuery({
    queryKey: ['diaries', 'infinite', user?.id],
    queryFn: ({ pageParam = 0 }) => {
      console.log('📊 getDiaries 호출:', { pageSize, pageParam });
      return getDiaries(pageSize, pageParam);
    },
    enabled: !!user,
    getNextPageParam: (lastPage, allPages, lastPageParam = 0) => {
      console.log('📊 getNextPageParam:', {
        lastPageLength: lastPage.length,
        pageSize,
        lastPageParam,
        allPagesLength: allPages.length,
        totalItems: allPages.reduce((sum, page) => sum + page.length, 0),
        hasMore: lastPage.length >= pageSize
      });
      
      // 마지막 페이지의 아이템 수가 pageSize보다 작으면 더 이상 페이지가 없음
      if (lastPage.length < pageSize) {
        return undefined;
      }
      
      // 다음 페이지 파라미터 계산 (현재까지 로드된 총 아이템 수)
      const nextPageParam = allPages.reduce((sum, page) => sum + page.length, 0);
      return nextPageParam;
    },
    staleTime: 1000 * 60 * 5, // 5분
    cacheTime: 1000 * 60 * 30, // 30분
    retry: 2,
  });
};

// 일기 상세 조회 훅
export const useDiary = (diaryId: string) => {
  return useQuery({
    queryKey: ['diary', diaryId],
    queryFn: () => getDiary(diaryId),
    enabled: !!diaryId,
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });
};

// 일기 생성 훅
export const useCreateDiary = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: createDiary,
    onSuccess: (newDiary) => {
      // 일기 목록 캐시 무효화
      queryClient.invalidateQueries(['diaries', user?.id]);
      
      // 새로 생성된 일기를 캐시에 추가
      queryClient.setQueryData(['diary', newDiary.id], newDiary);
      
      console.log('✅ 일기 생성 완료 및 캐시 업데이트');
    },
    onError: (error) => {
      console.error('❌ 일기 생성 실패:', error);
    },
  });
};

// 일기 수정 훅
export const useUpdateDiary = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: ({ diaryId, updates }: { diaryId: string; updates: any }) => 
      updateDiary(diaryId, updates),
    onSuccess: (updatedDiary, { diaryId }) => {
      // 일기 목록 캐시 무효화
      queryClient.invalidateQueries(['diaries', user?.id]);
      
      // 수정된 일기 캐시 업데이트
      queryClient.setQueryData(['diary', diaryId], updatedDiary);
      
      console.log('✅ 일기 수정 완료 및 캐시 업데이트');
    },
    onError: (error) => {
      console.error('❌ 일기 수정 실패:', error);
    },
  });
};

// 일기 삭제 훅 - 공식 문서 기반 + 실용적 접근법
export const useDeleteDiary = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: deleteDiary,
    onSuccess: async (_, diaryId) => {
      // 1. 공식 권장: Cache Invalidation (백그라운드 리페치)
      await queryClient.invalidateQueries({ 
        queryKey: ['diaries'], 
        exact: false,
        refetchType: 'active' // 활성 쿼리만 즉시 리페치
      });
      
      // 2. 추가 보험: 옵티미스틱 업데이트로 즉시 UI 반영
      queryClient.setQueriesData(
        { queryKey: ['diaries'], exact: false },
        (oldData: any) => {
          if (Array.isArray(oldData)) {
            return oldData.filter((diary: any) => diary.id !== diaryId);
          }
          return oldData;
        }
      );
      
      console.log('✅ 일기 삭제 완료 - Cache Invalidation + Optimistic Update');
    },
    onError: (error) => {
      console.error('❌ 일기 삭제 실패:', error);
    },
  });
};
