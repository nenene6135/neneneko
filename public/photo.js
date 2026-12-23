// 自訂大頭貼：選照片、拖曳／縮放／旋轉裁切，縮成小圖後才送出
const PHOTO_OK = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const VIEW = 480, HOLE = 400;
const crop = { img: null, zoom: 1, cx: 0, cy: 0, pts: new Map(), pinch: 0, done: null };
const cropDlg = document.querySelector('#crop'), cv = document.querySelector('#cropCanvas'), zoomEl = document.querySelector('#cropZoom');

function photoFace(src, mood = 'ok') {
  return `<span class="cat photo ${mood}"><img src="${src}" alt="" draggable="false"></span>`;
}
function loadImg(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
}
// 統一畫到畫布上：縮小大照片、補白色底，也順便處理旋轉
function toCanvas(img, turn = false) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, 900 / Math.max(w, h));
  const c = document.createElement('canvas'), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  c.width = turn ? H : W; c.height = turn ? W : H;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  if (turn) { x.translate(H, 0); x.rotate(Math.PI / 2); }
  x.drawImage(img, 0, 0, W, H);
  return c;
}
const scale = () => HOLE / Math.min(crop.img.width, crop.img.height) * crop.zoom;
function paint(ctx, size, area) {
  const k = size / area, s = scale() * k;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(crop.img, size / 2 - crop.cx * s, size / 2 - crop.cy * s, crop.img.width * s, crop.img.height * s);
}
function drawCrop() {
  if (!crop.img) return;
  const half = HOLE / 2 / scale(), lim = (v, max) => Math.min(Math.max(v, half), max - half);
  crop.cx = lim(crop.cx, crop.img.width); crop.cy = lim(crop.cy, crop.img.height);
  zoomEl.value = crop.zoom;
  const x = cv.getContext('2d'), m = VIEW / 2;
  paint(x, VIEW, VIEW);
  x.fillStyle = 'rgba(234,246,251,.78)';
  x.beginPath(); x.rect(0, 0, VIEW, VIEW); x.moveTo(m + HOLE / 2, m); x.arc(m, m, HOLE / 2, 0, Math.PI * 2); x.fill('evenodd');
  x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(m, m, HOLE / 2, 0, 7); x.stroke();
}
function setZoom(z) { crop.zoom = Math.min(5, Math.max(1, z)); drawCrop(); }
function openCrop(img, at, done) {
  crop.img = img; crop.done = done; crop.pts.clear();
  Object.assign(crop, at || { cx: img.width / 2, cy: img.height / 2, zoom: 1 });
  cropDlg.showModal(); drawCrop();
}
function finishCrop() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  paint(c.getContext('2d'), 160, HOLE);
  let q = 0.88, out;
  do { out = c.toDataURL('image/jpeg', q); q -= 0.12; } while (out.length > 24000 && q > 0.2);
  const { img, cx, cy, zoom, done } = crop;
  cropDlg.close();
  done(out, { src: img.toDataURL('image/jpeg', 0.85), cx, cy, zoom });
}
cropDlg.addEventListener('close', () => { crop.img = null; crop.done = null; });
document.querySelector('#cropTurn').onclick = () => {
  const { cx, cy, img } = crop;
  crop.img = toCanvas(img, true); crop.cx = img.height - cy; crop.cy = cx; drawCrop();
};
document.querySelector('#cropOk').onclick = finishCrop;
document.querySelector('#cropCancel').onclick = () => cropDlg.close();
zoomEl.oninput = () => setZoom(+zoomEl.value);
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); crop.pts.set(e.pointerId, [e.clientX, e.clientY]); crop.pinch = 0; });
cv.addEventListener('pointermove', e => {
  const p = crop.pts.get(e.pointerId);
  if (!p || !crop.img) return;
  const s = scale() * cv.getBoundingClientRect().width / VIEW, n = crop.pts.size;
  crop.cx -= (e.clientX - p[0]) / s / n; crop.cy -= (e.clientY - p[1]) / s / n;
  crop.pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (n === 2) {
    const [a, b] = [...crop.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (crop.pinch) crop.zoom = Math.min(5, Math.max(1, crop.zoom * d / crop.pinch));
    crop.pinch = d;
  }
  drawCrop();
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { crop.pts.delete(e.pointerId); crop.pinch = 0; }));
cv.addEventListener('wheel', e => { e.preventDefault(); setZoom(crop.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
cv.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d) return;
  e.preventDefault(); crop.cx += d[0] * 12 / scale(); crop.cy += d[1] * 12 / scale(); drawCrop();
});
