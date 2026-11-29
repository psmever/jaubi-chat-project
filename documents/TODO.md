# 인증 토큰 TODO

## 로그인 토큰

- [ ] `TokenModule`에 JWT 서명 키와 만료 시간을 설정하고 `TokenService`를 등록·내보내기
- [ ] 로그인 검증 성공 후 Access Token을 발급하고 실제 사용자 ID와 함께 반환
- [ ] `GET /api/v1/users/me`에 인증 가드를 적용하고 검증된 `sub`로 사용자 조회
- [ ] Refresh Token을 발급하고 DB에 해시와 만료 시각 저장
- [ ] `POST /api/v1/auth/refresh`에서 기존 Refresh Token 소비와 새 토큰 저장을 한 트랜잭션으로 처리하고 새 토큰 쌍 발급
- [ ] `POST /api/v1/auth/logout`에서 Refresh Token을 폐기하고 쿠키 삭제
- [ ] Bruno에서 로그인, 보호 API 접근, 토큰 누락·만료·변조, 갱신 후 기존 토큰 재사용 실패, 로그아웃 후 갱신 실패 확인

## 이메일 인증 토큰

- [ ] 일회성 토큰 생성과 SHA-256 해싱을 `TokenService`로 옮기고 회원가입과 이메일 인증 요청 흐름에 연결
- [ ] 이전에 발급된 인증 링크와 새 링크의 인증 동작, 만료 처리 확인
