# SPEC (프로젝트 지도) — repo-manager v1.0.0
완료 단계: [v1.0.0 완료] kdw0724 저장소 목록 조회·검색·다중 선택 삭제

## 파일 역할
- index.html: 템플릿 공통(#bar, 설정 모달) + `<main id="app-root">` 안에 rmSearch/rmAll/rmNone/rmReload/rmStatus/rmList/rmDelete
- repos.js: 앱 로직. 설정 모달에 저장된 PAT(localStorage `<경로>:settings`.token)로 `GET /user/repos?per_page=100&sort=created&direction=desc` 조회, 선택 삭제는 `DELETE /repos/kdw0724/{repo}` 순차 호출
- style.css: 끝부분 `Repo Manager` 블록(rm-*)
- storage.js: 템플릿 공통, 데이터 경로 kdw0724/my-secrets `data/repo-manager/` (자동 연결)
- config.json: appName=Repo Manager, appId=com.kdw0724.repomanager

## 규칙
- 보호 저장소(webview-template, my-secrets, repo-manager): 상단 고정, 체크박스 비활성(🔒 보호됨)
- 삭제 전 confirm 창, 완료 후 목록 새로고침
- PAT에 delete_repo 권한 필요
