// 全部為手繪 SVG，沒有使用官方立繪
const INK = '#3b4a5f';
const SPELL = {
  1: { name: '古代巨龍', color: '#4dbb9c', short: '其他人各扣 1～3', text: '擲骰 1～3，其他所有人扣這麼多生命。唸錯的話，換你自己擲骰扣生命！' },
  2: { name: '黑暗幽靈', color: '#a58be0', short: '其他人 −1，自己 +1', text: '其他所有人扣 1 點生命，你恢復 1 點。' },
  3: { name: '甜蜜的夢', color: '#ee9dcb', short: '自己恢復 1～3', text: '擲骰 1～3，你恢復這麼多生命。' },
  4: { name: '貓頭鷹', color: '#a9825f', short: '拿秘密石，活著 +1 分', text: '偷看並拿走 1 顆秘密石。這一局結束時你還有生命，就多得 1 分。' },
  5: { name: '閃電暴風雨', color: '#f0a43a', short: '左右兩鄰 −1', text: '左鄰和右鄰各扣 1 點生命。只有兩人時，對方扣 1 點。' },
  6: { name: '暴風雪', color: '#4fb9e3', short: '左鄰 −1', text: '左鄰（下一位行動的人）扣 1 點生命。' },
  7: { name: '火球', color: '#ec6f5e', short: '右鄰 −1', text: '右鄰（上一位行動的人）扣 1 點生命。' },
  8: { name: '魔法藥水', color: '#4a8ee0', short: '自己 +1', text: '你恢復 1 點生命。' },
};
const ICONS = {
  1: c => `<path d="M14 34c-5 4-10 2-10-4l-3 1 3-8 5 6-2 .5c0 3 3 3 5 0" fill="${c}"/><path d="M22 27C21 15 15 7 4 4c3 4 3 7 1 11 4-1 7 1 8 5 3-1 5 2 5 7Z" fill="#ffd0f5"/><path d="M34 11 27 4l2 10M39 9l-3-6" fill="#fff"/><path d="M12 34c0-7 6-10 12-11 1-9 5-14 12-14 4 0 6 2 7 5l4 3c1 4-2 7-7 7h-4c0 10-4 17-13 17-7 0-11-2-11-7Z" fill="${c}"/><path d="M29 25c1 8-2 14-8 15-4 0-6-1-7-4 7 0 10-5 11-10Z" fill="#fff" stroke-width="1.4"/><path d="M17 41v4M26 40v4M38 20l6-.5" fill="none"/><path d="M37 14.5v.1" fill="none" stroke-width="4"/>`,
  2: c => `<path d="M9 42V22C9 12 15 5 24 5s15 7 15 17v20l-5-4-5 4-5-4-5 4-5-4Z" fill="${c}"/><ellipse cx="18" cy="21" rx="2.5" ry="4" fill="#fff"/><ellipse cx="30" cy="21" rx="2.5" ry="4" fill="#fff"/><path d="M20 31c2-3 6-3 8 0" fill="none"/>`,
  3: c => `<path d="M29 6C17 7 9 15 9 25c0 10 8 17 18 17 6 0 11-3 14-8-14 3-23-13-12-28Z" fill="${c}"/><path d="M33 13h7l-7 8h7" fill="none"/><path d="M17 27c1 2 4 2 5 0" fill="none"/>`,
  4: c => `<path d="M18 43v2.500M22 43v2.500M27 43v2.500M31 43v2.500" stroke="#e8962e" fill="none" stroke-width="3"/><path d="M7 4c3 4 8 5 17 5s14-1 17-5c2 5 2 9 1 12 2 4 2 8 2 11 0 11-8 17-20 17S4 38 4 27c0-3 0-7 2-11-1-3-1-7 1-12Z" fill="#dcb48a"/><path d="M6 24c-3 7-1 14 5 17 3-5 1-13-5-17ZM42 24c3 7 1 14-5 17-3-5-1-13 5-17Z" fill="${c}"/><path d="M24 14c-3-4-9-5-13-2-5 4-5 12-1 16 4 3 10 3 14 0 4 3 10 3 14 0 4-4 4-12-1-16-4-3-10-2-13 2Z" fill="#fff6e6" stroke-width="1.500"/><g stroke="none"><ellipse cx="24" cy="37" rx="9" ry="6" fill="#fff6e6"/><path d="M19 35q1.500 2.500 3 0M26 35q1.500 2.500 3 0M22.500 39q1.500 2.500 3 0" fill="none" stroke="${c}" stroke-width="1.600"/><circle cx="16" cy="20" r="6" fill="#ffc93d"/><circle cx="32" cy="20" r="6" fill="#ffc93d"/><circle cx="16.500" cy="20" r="4.400" fill="${INK}"/><circle cx="31.500" cy="20" r="4.400" fill="${INK}"/><circle cx="18" cy="18.200" r="1.700" fill="#fff"/><circle cx="33" cy="18.200" r="1.700" fill="#fff"/><ellipse cx="11" cy="27.500" rx="2.600" ry="1.500" fill="#ffb3bd"/><ellipse cx="37" cy="27.500" rx="2.600" ry="1.500" fill="#ffb3bd"/></g><path d="M21.500 24.500h5L24 29Z" fill="#ffa62e" stroke-width="1.500"/>`,
  5: c => `<path d="M12 27c-5 0-8-3-8-8 0-4 3-7 7-7 2-5 6-8 12-8s11 4 12 9c5 0 9 3 9 7 0 5-4 7-8 7Z" fill="#fff"/><path d="m26 17-11 15h8l-4 13 14-18h-8l5-10Z" fill="${c}"/>`,
  6: c => `<path d="m24 4 7 12 13-1-7 11 7 11-13-1-7 9-7-9-13 1 7-11-7-11 13 1Z" fill="${c}"/><path d="M24 15v20M15 20l18 10M33 20 15 30" fill="none" stroke="#fff"/>`,
  7: c => `<path d="M42 5c-3 6-2 8 0 11-3-1-4 0-4 3 2 13-5 24-17 24C11 43 5 36 5 28c0-11 8-17 17-17 3-5 8-6 20-6Z" fill="${c}"/><circle cx="20" cy="28" r="9" fill="#fff"/><path d="M16 29c0-3 2-5 5-5" fill="none"/>`,
  8: c => `<path d="M19 6h10v11c7 3 11 8 11 14 0 8-7 13-16 13S8 39 8 31c0-6 4-11 11-14Z" fill="#fff"/><path d="M9 29c5-3 9 2 15 0s10-2 15 0c2 9-5 15-15 15S7 38 9 29Z" fill="${c}"/><rect x="17" y="3" width="14" height="6" rx="2" fill="#e8c79a"/><circle cx="19" cy="36" r="2" fill="#fff" stroke="none"/><circle cx="28" cy="34" r="1.6" fill="#fff" stroke="none"/>`,
};
const icon = n => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n](SPELL[n].color)}</svg>`;

const LOOKS = [
  ['#bcdee9', '水縹', '<path d="M39 25l4-9 7 7 7-7 4 9Z" fill="#fff"/>'],
  ['#ffd0f5', '櫻', '<path d="M50 23c-8-9-14 0-9 4 3 2 7 0 9-4Zm0 0c8-9 14 0 9 4-3 2-7 0-9-4Z" fill="#fff"/>'],
  ['#cfc6f5', '藤', '<path d="M29 32 53 5l15 24c-12-5-26-4-39 3Z" fill="#7a6cc0"/><path d="M25 34c14-9 32-11 50-3" fill="none" stroke-width="5"/>'],
  ['#bfe9d6', '若葉', '<path d="M50 27c-1-8 3-14 12-14 0 8-4 12-12 14Zm0 0c0-6-4-10-11-10 0 6 4 10 11 10Z" fill="#6cc7a0"/>'],
  ['#ffe2a6', '星月', '<path d="m50 7 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z" fill="#fff"/>'],
  ['#5d6c86', '夜', '<path d="M16 55C14 5 86 5 84 55" fill="none" stroke-width="5"/><rect x="9" y="49" width="12" height="20" rx="6" fill="#bcdee9"/><rect x="79" y="49" width="12" height="20" rx="6" fill="#bcdee9"/>'],
];
function cat(i, mood = 'ok') {
  const [c, , extra] = LOOKS[i] || LOOKS[0];
  const line = i === 5 ? '#26334a' : INK, face = i === 5 ? '#fff' : INK;
  const eyes = mood === 'ko' ? '<path d="m34 52 7 7m0-7-7 7M59 52l7 7m0-7-7 7"/>' : mood === 'win' ? '<path d="M33 57c2-5 7-5 9 0M58 57c2-5 7-5 9 0"/>' : `<ellipse cx="38" cy="55" rx="3" ry="4" fill="${face}"/><ellipse cx="62" cy="55" rx="3" ry="4" fill="${face}"/>`;
  return `<svg class="cat" viewBox="0 0 100 100" aria-hidden="true" stroke="${line}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M20 38 21 14c6 1 13 6 17 11 8-2 16-2 24 0 4-5 11-10 17-11l1 24c7 7 11 15 11 25 0 19-17 29-41 29S9 82 9 63c0-10 4-18 11-25Z" fill="${c}"/>
<path d="M20 72c4 9 14 13 25 13" fill="none" stroke="#fff" stroke-width="4" opacity=".75"/>${extra}
<g fill="none" stroke="${face}">${eyes}<path d="M44 63c1 4 5 4 6 0 1 4 5 4 6 0"/><path d="M5 58l13 3M4 69l13-1M95 58l-13 3M96 69l-13-1" stroke="${line}"/></g>
<g fill="#ff9ec4" stroke="none" opacity=".75"><ellipse cx="29" cy="65" rx="5" ry="3"/><ellipse cx="71" cy="65" rx="5" ry="3"/></g></svg>`;
}

// 圖版右下角的夜空貓耳城堡
const CASTLE = `<svg class="castle" viewBox="0 0 320 150" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
<g fill="#e9f6fc"><path d="m40 24 3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM128 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="84" cy="50" r="2"/><circle cx="160" cy="46" r="2"/><circle cx="14" cy="66" r="2"/><circle cx="296" cy="20" r="2"/></g>
<path d="M0 150c30-34 70-40 110-24 50-30 120-32 210-6v30Z" fill="#40588a"/>
<g stroke="#23314f" stroke-width="3"><path d="M196 150V84l-4-26 20 13h18l20-13-4 26v66Z" fill="#a5d9f1"/><path d="M246 150V70l-4-32 24 16h18l24-16-4 32v80Z" fill="#bcdee9"/><path d="m199 67 11 7-10 6ZM243 67l-11 7 10 6ZM250 49l14 9-12 8ZM300 49l-14 9 12 8Z" fill="#ffd0f5" stroke="none"/><path d="M265 150v-22c0-12 20-12 20 0v22Z" fill="#40588a"/><path d="M262 88v8M288 88v8M212 96v7M230 96v7" stroke-width="6"/><path d="M270 103c1 4 5 4 5 0 0 4 4 4 5 0M217 109c1 3 4 3 4 0 0 3 3 3 4 0" fill="none"/></g></svg>`;

// 大招專用的大型立繪（左右對稱，畫一半再鏡射）
const mirror = (w, half) => `${half}<g transform="translate(${w} 0) scale(-1 1)">${half}</g>`;
const EPIC = {
  wings: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 800 600"><defs><linearGradient id="w" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff7a2b"/><stop offset=".45" stop-color="#a81b2c"/><stop offset="1" stop-color="#3a0a1e"/></linearGradient></defs><g stroke-linejoin="round" stroke-linecap="round" stroke="#1c0410" stroke-width="7">${mirror(800, '<path d="M425 340C455 240 500 160 560 100 640 72 720 62 796 34 770 110 762 170 778 256 738 214 700 224 684 340 645 286 606 302 588 412 552 360 505 372 468 452Z" fill="url(#w)"/><path d="M560 100 778 256M560 100 684 340M560 100 588 412" fill="none" stroke-width="9"/><path d="M560 100C500 160 455 240 425 340" fill="none" stroke-width="17"/><path d="m548 110-8-66 40 52Z" fill="#ffe0b0"/>')}</g></svg>`,
  dragon: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 800 600"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d32f3c"/><stop offset="1" stop-color="#4a0c20"/></linearGradient><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="q" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="600"><rect width="800" height="600" fill="url(#k)"/></mask><radialGradient id="m"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffb52e"/><stop offset="1" stop-color="#8f1420"/></radialGradient></defs><g mask="url(#q)" stroke-linejoin="round" stroke-linecap="round" stroke="#1c0410" stroke-width="7"><path d="M322 600C300 500 322 400 352 300h96c30 100 52 200 30 300Z" fill="url(#b)"/><path d="M356 600c-14-70-6-120 10-160h68c16 40 24 90 10 160Z" fill="#ffb469"/><path d="M362 470h76M354 512h92M352 556h96" fill="none" stroke-width="5"/>
${mirror(800, '<path d="M432 160C470 120 486 66 462 4c56 42 66 128 14 200Z" fill="#ffe0b0"/><path d="M468 204l72-22-62 66ZM466 258l58 12-66 28Z" fill="#8f1424"/>')}
<path d="M352 352c2 62 20 104 48 106 28-2 46-44 48-106Z" fill="#8f1424"/><ellipse cx="400" cy="372" rx="39" ry="56" fill="url(#m)" stroke-width="5"/>
<path d="M400 108c48 0 80 44 78 104-2 44-22 66-28 108-3 26-22 30-50 30s-47-4-50-30c-6-42-26-64-28-108-2-60 30-104 78-104Z" fill="url(#b)"/><path d="m400 96 15 44-15 60-15-60Z" fill="#ffb469"/>
${mirror(800, '<path d="M414 252c12-32 34-46 60-50-2 32-24 52-60 50Z" fill="#ffe14a"/><path d="m444 210-5 38" fill="none" stroke-width="8"/><path d="M408 242c14-34 40-56 72-54" fill="none" stroke-width="12"/><path d="m412 316 13-9" fill="none" stroke-width="9"/><path d="m446 334-9 48-13-36ZM420 347l-6 26-9-24Z" fill="#fff" stroke-width="4"/><path d="m436 412-4-34 -13 40ZM414 426l-3-26-9 28Z" fill="#fff" stroke-width="4"/>')}</g></svg>`,
  wraith: `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 640 640"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b3ff"/><stop offset=".45" stop-color="#6f45cf"/><stop offset="1" stop-color="#2a1266" stop-opacity=".05"/></linearGradient><radialGradient id="f" cy=".4"><stop offset="0" stop-color="#1d0a44"/><stop offset="1" stop-color="#070114"/></radialGradient><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8fbff"/><stop offset="1" stop-color="#2f8fd8"/></linearGradient></defs><g stroke-linejoin="round" stroke-linecap="round">
<path d="M320 18c74 34 158 104 164 246 6 130 58 220 92 346l-62-48-36 66-54-64-46 72-58-70-58 70-46-72-54 64-36-66-62 48c34-126 86-216 92-346 6-142 90-212 164-246Z" fill="url(#c)" stroke="#1a0838" stroke-width="7"/><path d="M212 420c-10 60-26 110-52 160M428 420c10 60 26 110 52 160M320 470v120" fill="none" stroke="#3a1c86" stroke-width="7" opacity=".6"/>
<path d="M320 92c74 26 110 92 108 178-2 98-54 158-108 158s-106-60-108-158c-2-86 34-152 108-178Z" fill="url(#f)" stroke="#a98bff" stroke-width="5"/>
${mirror(640, '<path d="M338 254c18-34 42-50 74-54 0 44-28 72-74 54Z" fill="url(#o)"/><path d="M462 470c44-30 62-64 54-112l-26-62 34 40-4-72 24 64 20-60 4 68 40-36-24 62c10 74-24 138-98 172Z" fill="#b69cff" stroke="#1a0838" stroke-width="7"/>')}
<path d="m244 312 24 20 24-20 28 22 28-22 24 20 24-20c-2 66-34 100-76 100s-74-34-76-100Z" fill="url(#o)"/><path d="m262 366 18-16 16 24 24-24 24 24 16-24 18 16c-12 26-32 40-58 40s-46-14-58-40Z" fill="#070114"/></g></svg>`,
};
