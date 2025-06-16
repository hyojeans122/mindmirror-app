// MindMirror Mobile - 날짜 유틸리티
// 일기 앱에서 사용하는 날짜 관련 함수들

/**
 * 오늘 날짜를 YYYY-MM-DD 형식으로 반환
 */
export const getTodayString = (): string => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Date 객체를 YYYY-MM-DD 형식으로 변환
 */
export const formatDateToString = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

/**
 * YYYY-MM-DD 문자열을 Date 객체로 변환
 */
export const parseStringToDate = (dateString: string): Date => {
  return new Date(dateString + 'T00:00:00');
};

/**
 * 날짜를 한국어 형식으로 포맷팅
 * 예: 2024-01-15 -> 2024년 1월 15일
 */
export const formatKoreanDate = (dateString: string): string => {
  const date = parseStringToDate(dateString);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  return `${year}년 ${month}월 ${day}일`;
};

/**
 * 상대적 날짜 표시
 * 예: 오늘, 어제, 3일 전
 */
export const getRelativeDate = (dateString: string): string => {
  const today = new Date();
  const targetDate = parseStringToDate(dateString);
  const diffTime = today.getTime() - targetDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return '오늘';
  } else if (diffDays === 1) {
    return '어제';
  } else if (diffDays === 2) {
    return '그저께';
  } else if (diffDays < 7) {
    return `${diffDays}일 전`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks}주 전`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months}개월 전`;
  } else {
    const years = Math.floor(diffDays / 365);
    return `${years}년 전`;
  }
};

/**
 * 요일 반환
 */
export const getDayOfWeek = (dateString: string): string => {
  const date = parseStringToDate(dateString);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return days[date.getDay()];
};

/**
 * 월의 첫 번째 날 반환
 */
export const getFirstDayOfMonth = (year: number, month: number): string => {
  const date = new Date(year, month - 1, 1);
  return formatDateToString(date);
};

/**
 * 월의 마지막 날 반환
 */
export const getLastDayOfMonth = (year: number, month: number): string => {
  const date = new Date(year, month, 0);
  return formatDateToString(date);
};

/**
 * N일 전/후 날짜 반환
 */
export const addDays = (dateString: string, days: number): string => {
  const date = parseStringToDate(dateString);
  date.setDate(date.getDate() + days);
  return formatDateToString(date);
};

/**
 * 두 날짜 사이의 일수 계산
 */
export const getDaysBetween = (startDate: string, endDate: string): number => {
  const start = parseStringToDate(startDate);
  const end = parseStringToDate(endDate);
  const diffTime = end.getTime() - start.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * 날짜 배열 생성 (시작일부터 종료일까지)
 */
export const getDateRange = (startDate: string, endDate: string): string[] => {
  const dates: string[] = [];
  let currentDate = startDate;
  
  while (currentDate <= endDate) {
    dates.push(currentDate);
    currentDate = addDays(currentDate, 1);
  }
  
  return dates;
};

/**
 * 현재 년월 반환
 */
export const getCurrentYearMonth = (): { year: number; month: number } => {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
};

/**
 * 시간 포맷팅 (생성/수정 시간용)
 */
export const formatDateTime = (dateTimeString: string): string => {
  const date = new Date(dateTimeString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

/**
 * 시간만 포맷팅
 */
export const formatTime = (dateTimeString: string): string => {
  const date = new Date(dateTimeString);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${hours}:${minutes}`;
};

/**
 * 월 이름 반환
 */
export const getMonthName = (month: number): string => {
  const months = [
    '1월', '2월', '3월', '4월', '5월', '6월',
    '7월', '8월', '9월', '10월', '11월', '12월'
  ];
  return months[month - 1];
};

/**
 * 날짜 유효성 검사
 */
export const isValidDate = (dateString: string): boolean => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) {
    return false;
  }
  
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
};

/**
 * 오늘 이전 날짜인지 확인
 */
export const isPastDate = (dateString: string): boolean => {
  const today = getTodayString();
  return dateString < today;
};

/**
 * 오늘 이후 날짜인지 확인
 */
export const isFutureDate = (dateString: string): boolean => {
  const today = getTodayString();
  return dateString > today;
};

/**
 * 오늘 날짜인지 확인
 */
export const isToday = (dateString: string): boolean => {
  const today = getTodayString();
  return dateString === today;
};
