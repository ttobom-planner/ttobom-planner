# 또봄 · 회독 플래너

회독 계획(16-8-4-2-1 · 단순 회독 · 망각곡선)을 자동으로 짜고, 날짜별로 체크하는 웹앱입니다.
데이터는 각자의 기기(브라우저)에만 저장됩니다.

## 수정하는 법
1. `dev/planner.html`을 고칩니다.
2. `python3 dev/build-site.py` → 배포 폴더 `public/`의 `index.html`, `sw.js` 등이 다시 만들어집니다.
3. `node dev/check.js` → 계획 생성 로직 전수 검사(약 68만 가지)를 돌립니다.

## 배포
Cloudflare Pages가 `public/` 폴더를 그대로 배포합니다 (빌드 명령 없음).

## 저작권
Copyright © 2026 또봄. All rights reserved. 무단 복제·배포·수정을 금합니다.
