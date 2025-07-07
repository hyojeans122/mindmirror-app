// MindMirror - OAuth Authentication Service
// v1.0 Production Ready

import { 
  signInWithGoogle as googleSignIn, 
  isGoogleSignInAvailable,
  translateGoogleError 
} from '../googleAuth';
import { signInWithApple } from '../auth';
import { isAppleSignInAvailable } from '../auth';
import { OAUTH_PROVIDERS, type OAuthProvider } from './constants';
import { type OAuthResponse } from './types';
import { secureLog, createAuthError } from './utils';

/**
 * 통합 OAuth 로그인 서비스
 * Google, Apple 등의 OAuth 제공자를 통한 로그인 처리
 */
export class OAuthService {
  /**
   * OAuth 제공자별 로그인 처리
   */
  static async signInWithOAuth(provider: OAuthProvider): Promise<OAuthResponse> {
    try {
      secureLog('info', `${provider} 로그인 시작`);
      
      switch (provider) {
        case OAUTH_PROVIDERS.GOOGLE:
          return await this.handleGoogleSignIn();
        
        case OAUTH_PROVIDERS.APPLE:
          return await this.handleAppleSignIn();
        
        default:
          throw new Error(`지원하지 않는 OAuth 제공자입니다: ${provider}`);
      }
    } catch (error: any) {
      secureLog('error', `${provider} 로그인 실패`, { error: error.message });
      throw createAuthError(error.message);
    }
  }

  /**
   * Google OAuth 로그인 처리
   */
  private static async handleGoogleSignIn(): Promise<OAuthResponse> {
    try {
      const result = await googleSignIn();
      
      return {
        success: true,
        user: result.user,
        session: result.session,
        userInfo: result.userInfo,
        isNewUser: result.isNewUser,
        message: result.isNewUser ? '회원가입이 완료되었습니다!' : '로그인 성공!'
      };
    } catch (error: any) {
      // Google 에러 메시지 번역
      const translatedMessage = translateGoogleError(error);
      throw createAuthError(translatedMessage);
    }
  }

  /**
   * Apple OAuth 로그인 처리
   */
  private static async handleAppleSignIn(): Promise<OAuthResponse> {
    try {
      const result = await signInWithApple();
      
      return {
        success: true,
        user: result.user,
        session: result.session,
        message: '로그인 성공!'
      };
    } catch (error: any) {
      throw createAuthError(error.message || 'Apple 로그인 중 오류가 발생했습니다.');
    }
  }

  /**
   * OAuth 제공자 가용성 확인
   */
  static async isOAuthAvailable(provider: OAuthProvider): Promise<boolean> {
    try {
      switch (provider) {
        case OAUTH_PROVIDERS.GOOGLE:
          return await isGoogleSignInAvailable();
        
        case OAUTH_PROVIDERS.APPLE:
          return await isAppleSignInAvailable();
        
        default:
          return false;
      }
    } catch (error: any) {
      secureLog('error', `${provider} 가용성 확인 실패`, { error: error.message });
      return false;
    }
  }

  /**
   * 모든 OAuth 제공자 가용성 확인
   */
  static async getAvailableProviders(): Promise<OAuthProvider[]> {
    const availableProviders: OAuthProvider[] = [];
    
    for (const provider of Object.values(OAUTH_PROVIDERS)) {
      if (await this.isOAuthAvailable(provider)) {
        availableProviders.push(provider);
      }
    }
    
    return availableProviders;
  }
}

// 편의 함수들
export const signInWithOAuth = OAuthService.signInWithOAuth.bind(OAuthService);
export const isOAuthAvailable = OAuthService.isOAuthAvailable.bind(OAuthService);
export const getAvailableProviders = OAuthService.getAvailableProviders.bind(OAuthService); 