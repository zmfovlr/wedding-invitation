// Apps Script 웹 앱 배포 주소를 입력하세요. 빈 값은 기기 내 미리보기입니다.
const sheetsUrl = "https://script.google.com/macros/s/AKfycbys7FV-kmEo-W6dynlyOHxXN1nwveVc-cJKmotmh57kqvgK_qdVlluH1vB0EhaeYpXMtw/exec";

// images 폴더에 사진을 넣고 아래 경로를 바꾸세요.
// 예시: cover: "images/cover.jpg",
// 빈 값이면 사진 공간만 유지하고, 장식과 배경은 표시하지 않습니다.
const images = {
  top: "",              // 상단 장식 (투명 PNG, 2.2:1)
  curtain: "",          // 양옆 커튼 (투명 PNG, 1:1)
  cover: "images/cover.webp?v=sage1",            // 표지 (4:5, 위쪽 30%에 제목 배치)
  date: "",             // 날짜 카드 전체 (7:10, 설정 시 날짜 텍스트 대체)
  dateFrame: "images/date-frame.webp?v=sage1", // 날짜 카드 바탕
  rings: "images/rings.webp?v=sage1", // 계좌 안내 장식
  dove: "",             // 날짜 카드 왼쪽 위
  bouquet: "",          // 날짜 카드 오른쪽 아래
  invitationBg: "images/invitationBg.webp?v=sage1",     // 모시는 글 배경
  couple: "images/couple.webp?v=sage1",           // 신랑 신부 (1:1)
  candle: "",           // 모시는 글 오른쪽
  flowers: "",          // 모시는 글 왼쪽 아래
  table: "",            // 모시는 글 오른쪽 아래
  venue: "images/venue.webp?v=sage1",            // 예식장 (4:3)
  map: "images/elora-map.png", // 공식 청첩장용 약도 (원본 비율)
  guestbookBg: "images/guestbookBg.webp?v=sage1",      // 방명록 배경
  cards: ["", "", "", ""], // 방명록 메시지 카드 배경
  momentsBg: "images/momentsBg.webp?v=sage1",        // 사진첩 배경
  gallery: ["images/portrait.webp?v=sage1", "images/bride.webp?v=sage1", "images/groom.webp?v=sage1", "images/garden.webp?v=sage1"], // 위, 왼쪽, 오른쪽, 아래 (3:2, 3:4, 3:4, 3:2)
  thanks: "images/thanks.webp?v=sage1"            // 감사 인사 (1:1)
};

// 예시 형식 { bank: "은행명", number: "계좌번호", holder: "예금주" }
const accounts = {
  groom: [],
  bride: []
};
