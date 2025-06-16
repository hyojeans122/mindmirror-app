// MindMirror Mobile - AsyncStorage 래퍼
// localStorage를 AsyncStorage로 대체

import AsyncStorage from '@react-native-async-storage/async-storage';

// 보안 로깅
const storageLog = (level: 'info' | 'error' | 'warn', message: string, data?: any) => {
  if (__DEV__) {
    console[level](`💾 [STORAGE] ${message}`, data);
  }
};

// 데이터 저장
export const setItem = async (key: string, value: any): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
    storageLog('info', '데이터 저장', { key });
  } catch (error) {
    storageLog('error', '데이터 저장 실패', { key, error });
    throw error;
  }
};

// 데이터 조회
export const getItem = async <T>(key: string): Promise<T | null> => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    if (jsonValue === null) {
      return null;
    }
    return JSON.parse(jsonValue) as T;
  } catch (error) {
    storageLog('error', '데이터 조회 실패', { key, error });
    return null;
  }
};

// 데이터 삭제
export const removeItem = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
    storageLog('info', '데이터 삭제', { key });
  } catch (error) {
    storageLog('error', '데이터 삭제 실패', { key, error });
    throw error;
  }
};

// 여러 데이터 삭제
export const removeItems = async (keys: string[]): Promise<void> => {
  try {
    await AsyncStorage.multiRemove(keys);
    storageLog('info', '다중 데이터 삭제', { keys });
  } catch (error) {
    storageLog('error', '다중 데이터 삭제 실패', { keys, error });
    throw error;
  }
};

// 모든 데이터 삭제
export const clearAll = async (): Promise<void> => {
  try {
    await AsyncStorage.clear();
    storageLog('info', '전체 데이터 삭제');
  } catch (error) {
    storageLog('error', '전체 데이터 삭제 실패', error);
    throw error;
  }
};

// 저장된 모든 키 조회
export const getAllKeys = async (): Promise<string[]> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    return keys;
  } catch (error) {
    storageLog('error', '키 목록 조회 실패', error);
    return [];
  }
};

// 특정 접두사를 가진 키들 조회
export const getKeysByPrefix = async (prefix: string): Promise<string[]> => {
  try {
    const allKeys = await getAllKeys();
    return allKeys.filter(key => key.startsWith(prefix));
  } catch (error) {
    storageLog('error', '접두사 키 조회 실패', { prefix, error });
    return [];
  }
};

// 사용자별 데이터 저장 (userId를 접두사로 사용)
export const setUserItem = async (userId: string, key: string, value: any): Promise<void> => {
  const userKey = `user_${userId}_${key}`;
  return setItem(userKey, value);
};

// 사용자별 데이터 조회
export const getUserItem = async <T>(userId: string, key: string): Promise<T | null> => {
  const userKey = `user_${userId}_${key}`;
  return getItem<T>(userKey);
};

// 사용자별 데이터 삭제
export const removeUserItem = async (userId: string, key: string): Promise<void> => {
  const userKey = `user_${userId}_${key}`;
  return removeItem(userKey);
};

// 특정 사용자의 모든 데이터 삭제
export const clearUserData = async (userId: string): Promise<void> => {
  try {
    const userKeys = await getKeysByPrefix(`user_${userId}_`);
    if (userKeys.length > 0) {
      await removeItems(userKeys);
      storageLog('info', '사용자 데이터 삭제 완료', { userId, count: userKeys.length });
    }
  } catch (error) {
    storageLog('error', '사용자 데이터 삭제 실패', { userId, error });
    throw error;
  }
};
