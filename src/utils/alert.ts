// 플랫폼별 Alert 구현
// 웹에서는 window.alert 사용, 모바일에서는 React Native Alert 사용

import { Alert as RNAlert, Platform } from 'react-native';

export const Alert = {
  alert: (title: string, message?: string, buttons?: any[], options?: any) => {
    if (Platform.OS === 'web') {
      // 웹 환경에서는 기본 alert 사용 (간단한 구현)
      const userConfirmed = window.confirm(message ? `${title}\n\n${message}` : title);
      
      if (buttons && buttons.length > 0) {
        // 첫 번째 버튼이 취소, 두 번째가 확인인 경우가 많음
        const confirmButton = buttons.find(btn => btn.style !== 'cancel');
        const cancelButton = buttons.find(btn => btn.style === 'cancel');
        
        if (userConfirmed && confirmButton?.onPress) {
          confirmButton.onPress();
        } else if (!userConfirmed && cancelButton?.onPress) {
          cancelButton.onPress();
        }
      }
      
      return userConfirmed;
    } else {
      // 모바일에서는 기본 React Native Alert 사용
      return RNAlert.alert(title, message, buttons, options);
    }
  }
};
