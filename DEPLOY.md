# 배포

Cloudflare Pages 자동 배포: main에 올리면 koneobi-lab.pages.dev에 반영됩니다.

## 파일

- `index.html`: 첫 화면. 열 때마다 새로 받으므로 작게 둡니다.
- `a/`: 꾸밈과 프로그램. 이름에 내용으로 만든 표시가 붙어서, 내용이 바뀌면 이름도 바뀝니다.
- `sw.js`: 한 번 연 앱을 인터넷 없이도 열리게 합니다.
- `version.json`: 설정의 "새 버전 확인"이 읽습니다.
- `tests/student-input-scenarios.cjs`: 답 칸의 단위와 실습 찾기 시험. `node tests/student-input-scenarios.cjs`

`index.html`, `a/`, `sw.js`, `version.json`은 앱 원본에서 한꺼번에 만든 것이라 직접 고치지 않습니다.
