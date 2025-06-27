#!/bin/bash

echo "🚀 MindMirror 앱 웹 테스트 시작..."

# 현재 디렉토리 확인
if [ ! -f "package.json" ]; then
    echo "❌ package.json을 찾을 수 없습니다. 올바른 디렉토리에서 실행하세요."
    exit 1
fi

# 필요한 dependencies 설치
echo "📦 Dependencies 설치 중..."
npm install

# 환경변수 확인
if [ ! -f ".env" ]; then
    echo "⚠️ .env 파일이 없습니다."
else
    echo "✅ .env 파일 확인됨"
fi

# 웹 모드로 실행
echo "🌐 웹 모드로 앱 시작..."
echo "브라우저에서 http://localhost:19006 으로 접속하세요"
echo "설정 > 디버그 모드로 이동하여 문제를 진단할 수 있습니다"

npx expo start --web
