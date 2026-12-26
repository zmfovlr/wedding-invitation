// Apps Script 웹 앱 배포 주소를 입력하세요. 빈 값은 기기 내 미리보기입니다.
const sheetsUrl = "https://script.google.com/macros/s/AKfycbys7FV-kmEo-W6dynlyOHxXN1nwveVc-cJKmotmh57kqvgK_qdVlluH1vB0EhaeYpXMtw/exec";

// images 폴더에 사진을 넣고 아래 경로를 바꾸세요.
// 예시: cover: "images/cover.jpg",
// 빈 값이면 사진 공간만 유지하고, 장식과 배경은 표시하지 않습니다.
const images = {
  top: "",              // 상단 장식 (투명 PNG, 2.2:1)
  curtain: "images/ivory-drapes.png", // 표지 상단과 양옆 커튼 (ivory-drapes-mask.svg)
  cover: "images/cover.webp?v=portraits1",      // 표지 (2:3, 제목 아래)
  date: "",             // 날짜 카드 전체 (7:10, 설정 시 날짜 텍스트 대체)
  dateFrame: "images/date-frame-lace.webp", // 날짜 카드 바탕
  rings: "images/rings.webp?v=sage1", // 계좌 안내 장식
  dove: "",             // 날짜 카드 왼쪽 위
  bouquet: "",          // 날짜 카드 오른쪽 아래
  invitationBg: "images/invitationBg.webp?v=sage1",     // 모시는 글 배경
  couple: "images/couple.webp?v=portraits1",    // 모시는 글 (투명 배경)
  candle: "",           // 모시는 글 오른쪽
  flowers: "",          // 모시는 글 왼쪽 아래
  table: "",            // 모시는 글 오른쪽 아래
  venue: "images/ELORA-Walk-In.webp",             // 예식장 입장 (3:2)
  map: "images/elora-map.png", // 공식 청첩장용 약도 (원본 비율)
  weddingCar: "images/wedding-car.webp", // 오시는 길 하단 웨딩카 (40:21)
  guestbookFilm: "images/guestbook-film.webp", // 축하 메시지 제목 위 필름 (3:2)
  cards: ["", "", "", ""], // 방명록 메시지 카드 배경
  momentsBg: "images/momentsBg.webp?v=sage1",        // 사진첩 배경
  gallery: [ // 세로 사진 5장, 위에서 아래로 각 줄의 왼쪽부터
    "images/moments/smile.jpg",
    "images/moments/sunlight.jpg",
    "images/moments/rings.jpg",
    "images/moments/clock.jpg",
    "images/moments/walk.jpg"
  ],
  thanks: "images/thanks.webp?v=portraits1"     // 감사 인사 (투명 배경)
};

// 예시 형식 { bank: "은행명", number: "계좌번호", holder: "예금주" }
const accounts = {
  groom: [],
  bride: []
};
