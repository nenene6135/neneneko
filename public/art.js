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

// 手繪蠟筆風小動物
const CRAYON = '#2b2422';
const spark = (x, y, r, c = '#ffd45e') => `<path d="M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z" fill="${c}" stroke-width="1.6"/>`;
const flower = (x, y, r, c) => `<g stroke-width="1.8">${[0, 72, 144, 216, 288].map(d => `<circle cx="${(x + r * .75 * Math.sin(d * Math.PI / 180)).toFixed(1)}" cy="${(y - r * .75 * Math.cos(d * Math.PI / 180)).toFixed(1)}" r="${r * .55}" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * .42}" fill="#ffd45e"/></g>`;
const nostrils = (x, y, g = 4) => `<path d="M${x - g} ${y}v1.500M${x + g} ${y}v1.500" fill="none" stroke-width="3.400"/>`;
// 每款：底色、名稱、身體顏色；back 在身體後面，front 在身體上面，mouth 是平常的嘴，eyes 是兩眼位置
const LOOKS = [
  { bg: '#c4e4f1', name: '企鵝', fill: '#5f759e', back: '<path d="M50 26c-2-7 2-12 6-15 0 5 2 6 7 4-2 4-1 7 0 11Z" fill="#5f759e"/>',
    front: '<path d="M56 43c-7-10-29-8-31 11-2 21 10 39 32 39 19 0 32-17 30-38-2-19-23-22-31-12Z" fill="#fffdf7" stroke-width="2.800"/><path d="M19 79c21 12 52 13 77-3l1 8c-22 15-54 16-74 4Z" fill="#ef6f6a" stroke-width="3.200"/><path d="M76 86l3 14 9-3-4-14Z" fill="#ef6f6a" stroke-width="3"/>',
    mouth: '<path d="M48 60c4-5 11-6 16-1-4 7-11 8-16 1Z" fill="#ffab3d" stroke-width="2.800"/>', deco: '<g fill="none" stroke="#6fa8dc" stroke-width="2.500"><path d="M13 19v14M7 22.500l12 7M19 22.500l-12 7M105 13v14M99 16.500l12 7M111 16.500l-12 7"/></g>' },
  { bg: '#ffe08f', name: '小雞', fill: '#fffdf7', back: '<path d="M40 30c-6-9 3-17 9-10 0-11 13-13 15-2 7-7 15 1 8 13Z" fill="#ef5f55"/>',
    front: '<path d="M17 66c4 3 12 3 16-1M98 63c-4 4-11 5-15 1" fill="none"/>', mouth: '<path d="M46 60c5-6 14-7 20-1-5 7-14 8-20 1Z" fill="#ffab3d" stroke-width="2.800"/><path d="M46 60q10 2 20-1" stroke-width="2.200"/><path d="M53 66c-4 7 6 9 6 0" fill="#ef5f55" stroke-width="2.600"/>',
    deco: `<path d="M14 13c5 0 8 8 8 12a8 8 0 0 1-16 0c0-4 3-12 8-12Z" fill="#fff" stroke-width="2"/>${spark(104, 22, 7)}` },
  { bg: '#cfe3ff', name: '小狗', fill: '#f8e2c0', front: '<ellipse cx="70" cy="52" rx="11" ry="12" fill="#dba878" stroke="none"/><path d="M34 29C20 22 9 32 8 47c-1 10 1 17 6 18 7 1 9-8 12-16 2-7 6-12 8-20ZM80 28c14-7 26 2 28 17 1 10-1 17-6 18-7 1-9-7-12-15-3-7-8-12-10-20Z" fill="#b07a50"/>',
    mouth: '<path d="M52 65c0 9 9 9 9 0Z" fill="#ff8f8a" stroke-width="2.400"/><path d="M48 63q4 4.500 8.500 0 4 4.500 8.500 0"/>', nose: '<ellipse cx="56" cy="58" rx="4.800" ry="3.400" fill="#2b2422" stroke="none"/>', mouthY: 6,
    deco: '<path d="M98 12c-1-5 6-6 6-2 4-2 7 4 3 6l-8 9c1 5-6 6-6 2-4 2-7-4-3-6Z" fill="#fff" stroke-width="2"/>' },
  { bg: '#ffdbe6', name: '小豬', fill: '#ffc6d0', back: '<path d="M102 73c10 2 13-8 7-9-5 0-5 7 1 8 3 0 5-1 6-3" fill="none" stroke-width="3.400"/>', front: '<path d="M25 39C20 28 20 19 23 15c8 0 16 5 20 12M71 26c4-7 11-12 19-12 3 5 3 14-1 23" fill="#ff9db0"/><ellipse cx="56" cy="60" rx="12" ry="8.500" fill="#ff9db0" stroke-width="3"/>',
    nose: nostrils(56, 59), mouth: '<path d="M50 73q6 5 12 0"/>', mouthY: 13, deco: `${flower(11, 26, 7, '#fff')}<path d="M106 22c-9-6-2-14 1-7 5-6 11 2-1 7Z" fill="#ff8fa6" stroke-width="1.800"/>` },
  { bg: '#e3d6f8', name: '兔子', fill: '#fffdf7', back: '<path d="M33 32C23 14 25 1 33 1c9 0 14 13 14 27ZM68 27C67 12 73 0 81 1c8 1 8 16 0 31Z" fill="#fffdf7"/><path d="M34 9c1 6 3 10 5 15M79 9c-1 6-3 10-5 14" fill="none" stroke="#ffb3c4" stroke-width="5"/>',
    mouth: '<path d="M52 66v6h8v-6Z" fill="#fff" stroke-width="2.200"/><path d="M48 63q4 4 8 0 4 4 8 0"/>', nose: '<path d="M53 57.500h6l-3 3.500Z" fill="#ff8fa6" stroke-width="2.200"/>', mouthY: 6,
    deco: '<path d="M99 16l12 5-15 13c-3-6 0-13 3-18Z" fill="#ff9a4c" stroke-width="2"/><path d="M105 17l1-9M108 19l8-5" fill="none" stroke="#6fae6a" stroke-width="3"/>' },
  { bg: '#d3ecc4', name: '小牛', fill: '#fffdf7', back: '<path d="M31 32C22 26 20 17 24 11c3 6 9 9 16 12ZM81 30c9-5 11-14 7-20-3 6-9 9-16 12Z" fill="#f3dca8"/><path d="M24 40C15 32 6 33 4 40c4 7 12 9 18 6ZM91 38c9-8 18-7 20 0-4 7-12 9-18 6Z" fill="#fffdf7"/>',
    front: '<path d="M61 26c14-1 28 5 34 18 3 8-1 16-9 17-12 1-15-8-17-16-2-7-10-10-8-19ZM17 74c6-3 13 1 14 8 0 5-2 8-5 9-5-4-8-10-9-17Z" fill="#5a504c" stroke="none"/><circle cx="69.800" cy="53" r="6" fill="#fffdf7" stroke="none"/><ellipse cx="56" cy="65" rx="17" ry="10" fill="#ffc9c9" stroke-width="3"/>',
    nose: nostrils(56, 62, 6), mouth: '<path d="M51 69q5 4 10 0"/>', mouthY: 8, cheeks: 66, deco: `${flower(12, 20, 7, '#fff')}${flower(107, 18, 6, '#ffe6a3')}` },
  { bg: '#cfe9e6', name: '綿羊', fill: '#fffdf7', back: '<g fill="#fffdf7"><circle cx="20" cy="50" r="10"/><circle cx="17" cy="70" r="10"/><circle cx="27" cy="88" r="10"/><circle cx="46" cy="96" r="10"/><circle cx="67" cy="96" r="10"/><circle cx="87" cy="86" r="10"/><circle cx="98" cy="69" r="10"/><circle cx="95" cy="49" r="10"/></g>', bare: 1,
    front: '<path d="M27 48C16 44 9 49 10 56c6 5 14 4 19 0ZM85 46c11-4 18 1 17 8-6 5-14 4-19 0Z" fill="#e9c6a6"/><path d="M56 36c-19 0-31 10-31 25s13 24 31 24 31-10 31-25-12-24-31-24Z" fill="#f8dfc6" stroke-width="3.200"/><path d="M29 47c-9-2-8-14 1-14-2-10 10-14 16-7 3-9 16-9 19-1 6-7 18-2 16 7 9 0 11 12 2 15-5 5-12 2-14-2-4 6-12 5-14 0-4 5-11 5-14 0-3 4-8 5-12 2Z" fill="#fffdf7"/>',
    mouth: '<path d="M48 65q4 4 8 0 4 4 8 0"/>', nose: '<path d="M53 60h6l-3 3Z" fill="#2b2422" stroke-width="2"/>', mouthY: 8, eyeY: 3, cheeks: 67, deco: `${spark(107, 20, 7)}<path d="M4 25c0-5 7-6 8-2 4-4 11-1 9 4 3 2 1 6-2 6H6c-4 0-5-5-2-8Z" fill="#fff" stroke-width="2"/>` },
  { bg: '#ffe9a8', name: '青蛙', fill: '#93d18c', front: '<path d="M27 83c12 10 42 11 57-2-4 9-16 16-28 16-11 0-23-4-29-14Z" fill="#dff3c8" stroke="none"/><circle cx="35" cy="28" r="12.500" fill="#93d18c"/><circle cx="76" cy="26" r="12.500" fill="#93d18c"/><circle cx="35" cy="28" r="7.500" fill="#fff" stroke="none"/><circle cx="76" cy="26" r="7.500" fill="#fff" stroke="none"/>',
    eyes: [35, 28, 76, 26], mouth: '<path d="M36 54q20 20 41-1-6 22-21 22T36 54Z" fill="#ff8f8a"/>', nose: nostrils(56, 49, 3), cheeks: 58,
    deco: '<path d="M107 39c6 8 9 11 9 16a8 8 0 0 1-16 0c0-5 2-8 7-16Z" fill="#a5d9f1" stroke-width="1.800"/><circle cx="10" cy="28" r="5" fill="#bfeee9" stroke-width="1.800"/><circle cx="8" cy="14" r="3" fill="#bfeee9" stroke-width="1.800"/>' },
  { bg: '#f7e0b0', name: '猴子', fill: '#c48f62', back: '<circle cx="14" cy="54" r="10" fill="#c48f62"/><circle cx="103" cy="51" r="10" fill="#c48f62"/><path d="M12 50c-4 2-4 7 0 9M105 47c4 2 4 7 0 9" fill="none" stroke="#f6d9b8" stroke-width="4"/><path d="M48 27c-3-8 1-14 6-15 0 4 2 6 4 7 2-5 6-7 10-6-3 4-3 8-4 14Z" fill="#8c5f3d"/>',
    front: '<path d="M56 41c-7-9-27-6-28 11-1 14 7 26 28 26 20 0 28-13 27-27-2-15-20-18-27-10Z" fill="#fbe3c6" stroke-width="2.800"/>', nose: nostrils(56, 57, 2.500), mouthY: 5,
    deco: '<path d="M8 17c2 10 9 15 19 13-3 5-10 7-16 4C5 31 4 23 8 17Z" fill="#ffd94f" stroke-width="2"/>' },
  { bg: '#dfe8b8', name: '熊貓', fill: '#fffdf7', back: '<circle cx="27" cy="29" r="11" fill="#4a4341"/><circle cx="87" cy="27" r="11" fill="#4a4341"/>', eyeColor: '#fff',
    front: '<ellipse cx="39" cy="55" rx="9.500" ry="11" transform="rotate(28 39 55)" fill="#4a4341" stroke="none"/><ellipse cx="72" cy="53.500" rx="9.500" ry="11" transform="rotate(-28 72 53.500)" fill="#4a4341" stroke="none"/>',
    mouth: '<path d="M48 66q4 4 8 0 4 4 8 0"/>', nose: '<ellipse cx="56" cy="61" rx="4" ry="2.800" fill="#2b2422" stroke="none"/>', mouthY: 9, cheeks: 69, deco: `<path d="M107 8v26M107 21l9-6M107 28l-9-6" fill="none" stroke="#6fae6a" stroke-width="4"/>${spark(9, 18, 6)}` },
];
// 線條的蠟筆顆粒，只在大圖使用
const GRAIN = '<filter id="crayon" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.600" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 4.350"/><feComposite in="d" operator="in"/></filter>';
function animal(i, mood = 'ok', big = false) {
  const L = LOOKS[i] || LOOKS[0], dy = L.eyeY || 0, my = L.mouthY || 0, cy = L.cheeks || 62;
  const [lx, ly, rx, ry] = L.eyes || [40.6, 54.6 + dy, 69.8, 53.2 + dy], ink = L.eyeColor || CRAYON;
  const cross = (x, y) => `<path d="m${x - 3.5} ${y - 3.5} 7 7m0-7-7 7"/>`, smile = (x, y) => `<path d="M${x - 5} ${y + 1.5}c2-5 8-5 10 0"/>`;
  const eyes = mood === 'ko' ? cross(lx, ly) + cross(rx, ry) : mood === 'win' ? smile(lx, ly) + smile(rx, ry) : `<g fill="${ink}" stroke="none"><ellipse cx="${lx}" cy="${ly}" rx="3.200" ry="3.100"/><ellipse cx="${rx}" cy="${ry}" rx="3.200" ry="3.100"/></g>`;
  const beak = i === 0 || i === 1;
  const mouth = mood === 'ko' && !beak ? `<path d="M48 ${62 + my}c3-4 5 3 8 0s4 2 7 0"/>` : L.mouth || `<path d="M51 ${55.5 + my}c4-1.500 8-1.700 10-1 2 2 .5 9.500-4.500 10.500-5 .5-6.500-5-5.500-9.500Z" fill="#ff8f8a" stroke-width="2.600"/>`;
  const body = L.bare ? `<path d="M56 24C36 24 16 44 16 68c0 18 18 32 40 32s42-12 44-34C100 42 78 24 56 24Z" fill="${L.fill}" stroke="none"/>`
    : `<path d="M56 24C44 24 35 28 28 35 18 45 14 56 14.600 68 15 80 20 90 30 95c8 4 17 5 27 5 15-1 33-10 40-21 6-10 6-23-1-35-6-10-22-20-40-20Z" fill="${L.fill}"/><path d="M95 58c2 14-6 27-26 34" fill="none" stroke="#8a5a2a" stroke-opacity=".13" stroke-width="5"/><path d="M83 31c8 5 13 12 15.500 19 4 11 3 21-2.500 29-5 8-15 14-26 18" fill="none" stroke-width="5.400"/>`;
  return `<svg class="cat${big ? ' big' : ''}" viewBox="0 0 120 120" aria-hidden="true" stroke="${CRAYON}" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round">${big ? GRAIN : ''}
<path d="M60 7c33-1 53 22 53 54 0 33-22 53-54 52C26 113 6 92 7 60 8 27 28 8 60 7Z" fill="${L.bg}" stroke="none"/>
<g ${big ? 'filter="url(#crayon)"' : ''}><g class="deco">${L.deco}</g><g transform="translate(2 3)">${L.back || ''}${body}
${L.front || ''}
<g fill="none" stroke-width="3"><g ${mood === 'ok' ? '' : `stroke="${ink}"`}>${eyes}</g>${L.nose || ''}${mouth}</g>
<g fill="#ff9fae" fill-opacity=".6" stroke="none"><ellipse cx="29" cy="${cy}" rx="5" ry="3.600"/><ellipse cx="82" cy="${cy - 2}" rx="5" ry="3.600"/></g></g></g></svg>`;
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
