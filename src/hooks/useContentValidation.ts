import { useState, useEffect, useMemo } from 'react';

/**
 * 일기 내용 검증 결과 타입
 */
export interface ContentValidationResult {
  /** 내용이 유효한지 여부 */
  isValid: boolean;
  /** 현재 글자 수 */
  charCount: number;
  /** 최소 글자 수 */
  minLength: number;
  /** 남은 글자 수 (음수면 초과) */
  remainingChars: number;
  /** 유효성 상태 메시지 */
  validationMessage: string;
  /** 검증 상태 ('valid' | 'invalid' | 'warning') */
  validationStatus: 'valid' | 'invalid' | 'warning';
}

/**
 * 일기 내용 검증을 위한 커스텀 훅
 * 
 * @param content - 검증할 내용
 * @param minLength - 최소 글자 수 (기본값: 50)
 * @param warningThreshold - 경고 임계값 (기본값: 30)
 * @returns ContentValidationResult
 */
export const useContentValidation = (
  content: string,
  minLength: number = 50,
  warningThreshold: number = 30
): ContentValidationResult => {
  const [charCount, setCharCount] = useState(0);
  const [isValid, setIsValid] = useState(false);

  // 실시간 글자 수 계산 및 유효성 검사
  useEffect(() => {
    // 앞뒤 공백 제거하고 글자 수 계산
    const trimmedContent = content.trim();
    const currentCount = trimmedContent.length;
    
    setCharCount(currentCount);
    setIsValid(currentCount >= minLength);
  }, [content, minLength]);

  // 메모이제이션을 통한 성능 최적화
  const validationResult = useMemo((): ContentValidationResult => {
    const remainingChars = minLength - charCount;
    let validationStatus: 'valid' | 'invalid' | 'warning' = 'invalid';
    let validationMessage = '';

    if (charCount >= minLength) {
      validationStatus = 'valid';
      validationMessage = 'AI 분석이 가능합니다';
    } else if (charCount >= warningThreshold) {
      validationStatus = 'warning';
      validationMessage = `AI 분석을 위해 ${remainingChars}자 더 입력해주세요`;
    } else {
      validationStatus = 'invalid';
      validationMessage = `최소 ${minLength}자 이상 입력해주세요 (현재: ${charCount}자)`;
    }

    return {
      isValid,
      charCount,
      minLength,
      remainingChars,
      validationMessage,
      validationStatus,
    };
  }, [isValid, charCount, minLength, warningThreshold]);

  return validationResult;
};

/**
 * 내용 검증 유틸리티 함수들
 */
export const contentValidationUtils = {
  /**
   * 내용이 AI 분석에 적합한지 검사
   */
  isValidForAnalysis: (content: string, minLength: number = 50): boolean => {
    return content.trim().length >= minLength;
  },

  /**
   * 글자 수 포맷팅 (예: "150 / 50자")
   */
  formatCharCount: (current: number, min: number): string => {
    return `${current} / ${min}자`;
  },

  /**
   * 진행률 계산 (0-100%)
   */
  calculateProgress: (current: number, min: number): number => {
    return Math.min(Math.round((current / min) * 100), 100);
  },
}; 