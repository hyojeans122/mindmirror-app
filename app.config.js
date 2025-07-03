import 'dotenv/config';

export default {
  expo: {
    name: "MindMirror",
    slug: "mindmirror-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon_mind.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    scheme: "mindmirror",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: process.env.EXPO_PUBLIC_IOS_BUNDLE_ID || "com.mindmirror.app",
      associatedDomains: [
        "applinks:auvlucrqmglxjuvagsvw.supabase.co",
        "applinks:mindmirror-seven.vercel.app"
      ],
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        CFBundleURLTypes: [
          {
            CFBundleURLName: "mindmirror-auth",
            CFBundleURLSchemes: ["mindmirror"]
          },
          {
            CFBundleURLName: "google-auth",
            CFBundleURLSchemes: [process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || "your-ios-client-id"]
          }
        ],
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: false,
          NSExceptionDomains: {
            "supabase.co": {
              NSExceptionRequiresForwardSecrecy: false,
              NSExceptionMinimumTLSVersion: "1.0",
              NSIncludesSubdomains: true
            },
            "openai.com": {
              NSExceptionRequiresForwardSecrecy: false,
              NSExceptionMinimumTLSVersion: "1.0",
              NSIncludesSubdomains: true
            },
            "vercel.app": {
              NSExceptionRequiresForwardSecrecy: false,
              NSExceptionMinimumTLSVersion: "1.0",
              NSIncludesSubdomains: true
            }
          }
        }
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      package: "com.mindmirror.app",
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          data: [
            {
              scheme: "mindmirror",
              host: "*"
            },
            {
              scheme: "https",
              host: "auvlucrqmglxjuvagsvw.supabase.co",
              pathPrefix: "/auth/v1/callback"
            },
            {
              scheme: "https",
              host: "mindmirror-seven.vercel.app",
              pathPrefix: "/auth/callback"
            }
          ],
          category: ["BROWSABLE", "DEFAULT"]
        }
      ]
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-secure-store",
      "expo-apple-authentication"
    ],
    extra: {
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      EXPO_PUBLIC_OPENAI_API_KEY: process.env.EXPO_PUBLIC_OPENAI_API_KEY,
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
      EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
      eas: {
        projectId: "4197f2d6-8538-47ae-a405-3c92f663868a"
      }
    }
  }
};
