// One-handle two-line connected slider (p5.js)
// Compact version with 20 px margins left/right
// - Preview (471×669) boven, slider (~461 px incl. label) eronder
// - Top:    [kawaiifull, 1,2,3,4,5]
//   • Segment top 1→2: zoom kawaiifull naar oog (1380,1390,3.15) + fade naar 1.jpg
//   • Segment top 2→3,3→4,4→5,5→6: crossfade tussen opeenvolgende images
// - Bottom: [classicfull, 6,7,8,9,10]
//   • Segment bottom 1→2: zoom classicfull naar oog (1275,1315,3.9) + fade naar 6.jpg
//   • Segment bottom 2→3,3→4,4→5,5→6: crossfade tussen opeenvolgende images
// - Verticaal links: kawaiifull ↔ classicfull (crossfade bij slepen)
// - Verticaal rechts: 5.jpg ↔ 10.jpg (crossfade bij slepen)
// - Klik op een punt (waar dan ook): korte crossfade van vorige image → nieuwe image
// - Punt-lock: exact op knooppunt → na animaties toon alleen beeld van dat punt.

const PREVIEW_W = 471, PREVIEW_H = 669;
const CANVAS_W  = PREVIEW_W + 40;   // 20 px marge L/R
const CANVAS_H  = PREVIEW_H + 260;

const previewBox = { w: PREVIEW_W, h: PREVIEW_H, x: 20, y: 24 };

// Slider (~461 px incl. label) onder de preview
const numPoints = 6;
const TOTAL_SLIDER_W = 461;
const LABEL_PAD = 10;
const trackTopY = previewBox.y + previewBox.h + 90;
const gapY      = 110;
const trackBotY = trackTopY + gapY;

// visuals
const lineThickness  = 2;
const pointRadius    = 8;
const pointHitRadius = 16;
const handleRadius   = 16;

// node-lock drempel
const NODE_LOCK_EPS = 0.75;

let topPts = [], botPts = [], nodes = [], segs = [];
let handle = { x:0, y:0, tx:0, ty:0, dragging:false };

// images
let topImgs = [], botImgs = [];

// vaste kalibratie
const kawaiiCalib  = { cx: 1380, cy: 1390, zoom: 3.15 };
const classicCalib = { cx: 1275, cy: 1315,  zoom: 3.9  };

// Fade state voor klik-jumps (teleport)
let teleportFade = {
  active: false,
  t: 0,
  duration: 10, // ~20 frames
  fromImg: null,
  toImg: null,
};

function preload() {
  topImgs = [
    loadImage("kawaiifull.jpg"),
    loadImage("1.jpg"),
    loadImage("2.jpg"),
    loadImage("3.jpg"),
    loadImage("4.jpg"),
    loadImage("5.jpg")
  ];
  botImgs = [
    loadImage("classicfull.jpg"),
    loadImage("6.jpg"),
    loadImage("7.jpg"),
    loadImage("8.jpg"),
    loadImage("9.jpg"),
    loadImage("10.jpg")
  ];
}

function setup() {
  createCanvas(CANVAS_W, CANVAS_H);
  textFont("sans-serif");
  textSize(16);
  textAlign(CENTER, CENTER);

  const labelW = max(textWidth("kawaii"), textWidth("classic")) + LABEL_PAD;
  const trackW = max(120, TOTAL_SLIDER_W - labelW);
  const originX = previewBox.x; // slider begint 20 px van links

  // x-posities (6 kolommen)
  const xs = [];
  for (let i = 0; i < numPoints; i++) {
    xs.push(originX + labelW + (i / (numPoints - 1)) * trackW);
  }

  for (let i = 0; i < numPoints; i++) {
    topPts.push({ x: xs[i], y: trackTopY, line: "top", idx: i });
    botPts.push({ x: xs[i], y: trackBotY, line: "bottom", idx: i });
  }
  nodes = [...topPts, ...botPts];

  // segmenten: top L→R, right V, bottom R→L, left V
  for (let k = 0; k < numPoints - 1; k++)
    segs.push({ a: topPts[k], b: topPts[k + 1], type: "top", k });
  segs.push({ a: topPts[numPoints - 1], b: botPts[numPoints - 1], type: "rightV" });
  for (let j = numPoints - 1; j > 0; j--)
    segs.push({ a: botPts[j], b: botPts[j - 1], type: "bottom", k: j });
  segs.push({ a: botPts[0], b: topPts[0], type: "leftV" });

  handle.x = topPts[0].x;
  handle.y = topPts[0].y;
  handle.tx = handle.x;
  handle.ty = handle.y;

  window._labelX = originX + labelW - LABEL_PAD;
}

function draw() {
  background(17);
  drawPreviewFrame();

  // Teleport-fade timer bijwerken
  if (teleportFade.active) {
    teleportFade.t += 1 / teleportFade.duration;
    if (teleportFade.t >= 1) {
      teleportFade.t = 1;
      teleportFade.active = false;
    }
  }

  const proj = nearestPointOnSegments(handle.x, handle.y, segs);
  const nn   = nearestNode(handle.x, handle.y, nodes);
  const lockDist = dist(handle.x, handle.y, nn.x, nn.y);

  if (!teleportFade.active && lockDist <= NODE_LOCK_EPS && !handle.dragging) {
    drawPreviewImageStrict(nn);
  } else {
    renderPreview(proj);
  }

  drawTrack();

  if (!handle.dragging) {
    const dx = handle.tx - handle.x,
          dy = handle.ty - handle.y;
    if (dx * dx + dy * dy > 0.0625) {
      handle.x = lerp(handle.x, handle.tx, 0.2);
      handle.y = lerp(handle.y, handle.ty, 0.2);
    } else {
      handle.x = handle.tx;
      handle.y = handle.ty;
    }
  } else {
    const p = nearestPointOnSegments(mouseX, mouseY, segs);
    handle.x = p.x;
    handle.y = p.y;
  }

  drawHandle(handle.x, handle.y);
}

// ---------- Preview rendering ----------
function renderPreview(proj) {
  // Als we in een klik-fade zitten: override alles
  if (teleportFade.active && teleportFade.fromImg && teleportFade.toImg) {
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(previewBox.x, previewBox.y, previewBox.w, previewBox.h);
    drawingContext.clip();

    drawingContext.globalAlpha = 1.0;
    drawFitWidth(teleportFade.fromImg);
    drawingContext.globalAlpha = teleportFade.t;
    drawFitWidth(teleportFade.toImg);
    drawingContext.globalAlpha = 1.0;

    drawingContext.restore();
    return;
  }

  const { segIndex, t } = proj;
  const seg = segs[segIndex];

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(previewBox.x, previewBox.y, previewBox.w, previewBox.h);
  drawingContext.clip();

  if (seg.type === "top" && seg.k === 0) {
    // kawaii: full → zoom oog → fade naar 1.jpg
    const imgFull = topImgs[0],
          imgFixed = topImgs[1];
    if (imgFull) zoomBridge(imgFull, kawaiiCalib, imgFixed, t, 0.82);
    else drawFitWidth(imgFixed);
  }
  else if (seg.type === "bottom" && seg.k === 1) {
    // classic: full → zoom oog → fade naar 6.jpg
    const imgFull = botImgs[0],
          imgFixed = botImgs[1];
    const tt = 1 - t; // segment is R→L gedefinieerd
    if (imgFull) zoomBridge(imgFull, classicCalib, imgFixed, tt, 0.82);
    else drawFitWidth(imgFixed);
  }
  else if (seg.type === "top" && seg.k >= 1) {
    // 1→2→3→4→5 (top rij)
    const fromImg = topImgs[seg.k];
    const toImg   = topImgs[seg.k + 1];
    if (fromImg && toImg) {
      drawingContext.globalAlpha = 1.0;
      drawFitWidth(fromImg);
      drawingContext.globalAlpha = t;
      drawFitWidth(toImg);
      drawingContext.globalAlpha = 1.0;
    } else drawFitWidth(fromImg || toImg);
  }
  else if (seg.type === "bottom" && seg.k >= 2) {
    // 10→9→8→7→6 (bottom rij, R→L)
    const fromImg = botImgs[seg.k];
    const toImg   = botImgs[seg.k - 1];
    if (fromImg && toImg) {
      drawingContext.globalAlpha = 1.0;
      drawFitWidth(fromImg);
      drawingContext.globalAlpha = t;
      drawFitWidth(toImg);
      drawingContext.globalAlpha = 1.0;
    } else drawFitWidth(fromImg || toImg);
  }
  else if (seg.type === "leftV") {
    // kawaiifull ↔ classicfull bij slepen langs linkerkant
    const fromImg = topImgs[0];  // kawaiifull
    const toImg   = botImgs[0];  // classicfull
    const tt = 1 - t; // t=0 onder, t=1 boven → tt=0 boven (kawaii), 1 onder (classic)
    drawingContext.globalAlpha = 1.0;
    drawFitWidth(fromImg);
    drawingContext.globalAlpha = tt;
    drawFitWidth(toImg);
    drawingContext.globalAlpha = 1.0;
  }
  else if (seg.type === "rightV") {
    // 5.jpg ↔ 10.jpg bij slepen langs rechterkant
    const fromImg = topImgs[numPoints - 1]; // 5.jpg
    const toImg   = botImgs[numPoints - 1]; // 10.jpg
    const tt = t; // t=0 boven (5), t=1 onder (10)
    drawingContext.globalAlpha = 1.0;
    drawFitWidth(fromImg);
    drawingContext.globalAlpha = tt;
    drawFitWidth(toImg);
    drawingContext.globalAlpha = 1.0;
  }
  else {
    const nn = nearestNode(handle.x, handle.y, nodes);
    drawPreviewImageStrict(nn);
  }

  drawingContext.restore();
}

// zoom van full → target crop + fade
function zoomBridge(imgFull, target, imgFixed, tt, crossStart = 0.82) {
  drawSourceCropFitWidth(imgFull, imgFull.width / 2, imgFull.height / 2, 1, 0);
  drawSourceCropFitWidth(imgFull, target.cx, target.cy, target.zoom, tt);
  const alpha = constrain(map(tt, crossStart, 1.0, 0.0, 1.0), 0, 1);
  if (imgFixed && alpha > 0) {
    tint(255, 255 * alpha);
    drawFitWidth(imgFixed);
    noTint();
  }
}

function drawPreviewImageStrict(node) {
  const img = node.line === "top" ? topImgs[node.idx] : botImgs[node.idx];
  drawFitWidth(img);
}

// ---------- Tekenen helpers ----------
function drawPreviewFrame() {
  noStroke();
  fill(255, 30);
  rect(previewBox.x - 2, previewBox.y - 2, previewBox.w + 4, previewBox.h + 4, 8);
  fill(0, 200);
  rect(previewBox.x, previewBox.y, previewBox.w, previewBox.h, 8);
  fill(255, 200);
  textSize(20);
  textAlign(CENTER, BOTTOM);
  text(
    "Move the circle to explore the painting process from",
    previewBox.x + previewBox.w / 2,
    previewBox.y + 705
  );
  text(
    "kawaii to classical eyes. What do you notice?",
    previewBox.x + previewBox.w / 2,
    previewBox.y + 730
  );
  textSize(16);
  textAlign(CENTER, CENTER);
}

function drawTrack() {
  stroke(255, 255, 255, 160);
  strokeWeight(lineThickness);
  line(topPts[0].x, trackTopY, topPts[numPoints - 1].x, trackTopY);
  line(botPts[0].x, trackBotY, botPts[numPoints - 1].x, trackBotY);
  line(topPts[0].x, trackTopY, botPts[0].x, trackBotY);
  line(topPts[numPoints - 1].x, trackTopY, botPts[numPoints - 1].x, trackBotY);

  noStroke();
  for (let p of nodes) {
    const d = dist(handle.x, handle.y, p.x, p.y);
    const glow = map(constrain(d, 0, 60), 0, 60, 220, 120);
    fill(255, glow);
    circle(p.x, p.y, pointRadius * 2);
  }

  fill(255);
  textAlign(RIGHT, CENTER);
  text("kawaii", _labelX, trackTopY - 2);
  text("classic", _labelX, trackBotY - 2);
  textAlign(CENTER, CENTER);
}

function drawHandle(cx, cy) {
  noFill();
  stroke(255);
  strokeWeight(3);
  circle(cx, cy, handleRadius * 2 + 4);
  noStroke();
  fill(255);
  circle(cx, cy, handleRadius * 2);
}

// ---------- Fit helpers ----------
function drawFitWidth(img) {
  if (!img || !img.width) return;
  const x = previewBox.x,
        y = previewBox.y,
        w = previewBox.w,
        h = previewBox.h;
  const s = w / img.width,
        drawH = img.height * s;
  image(img, x, y + (h - drawH) / 2, w, drawH);
}

function drawSourceCropFitWidth(img, cx, cy, zoom, amt = 1) {
  if (!img) return;
  const srcW = img.width / lerp(1, zoom, amt);
  const srcH = img.height / lerp(1, zoom, amt);
  const cX = lerp(img.width / 2, cx, amt),
        cY = lerp(img.height / 2, cy, amt);
  const sx = constrain(cX - srcW / 2, 0, img.width - srcW);
  const sy = constrain(cY - srcH / 2, 0, img.height - srcH);

  const x = previewBox.x,
        y = previewBox.y,
        w = previewBox.w,
        h = previewBox.h;
  const scale = w / srcW,
        drawH = srcH * scale;
  image(img, x, y + (h - drawH) / 2, w, drawH, sx, sy, srcW, srcH);
}

// ---------- Interactie ----------
function mousePressed() {
  const prevNode = nearestNode(handle.x, handle.y, nodes);

  if (dist(mouseX, mouseY, handle.x, handle.y) <= handleRadius + 10) {
    handle.dragging = true;
    return;
  }
  for (let p of nodes) {
    if (dist(mouseX, mouseY, p.x, p.y) <= pointHitRadius) {
      // Start altijd een fade van vorige naar nieuwe image (klik)
      if (prevNode) {
        const fromImg = prevNode.line === "top"
          ? topImgs[prevNode.idx]
          : botImgs[prevNode.idx];
        const toImg   = p.line === "top"
          ? topImgs[p.idx]
          : botImgs[p.idx];
        if (fromImg && toImg && fromImg !== toImg) {
          teleportFade.active = true;
          teleportFade.t = 0;
          teleportFade.fromImg = fromImg;
          teleportFade.toImg = toImg;
        }
      }

      handle.x = p.x;
      handle.y = p.y;
      handle.tx = p.x;
      handle.ty = p.y;
      handle.dragging = true;
      return;
    }
  }
  const proj = nearestPointOnSegments(mouseX, mouseY, segs);
  if (proj.dist <= 18) {
    handle.x = proj.x;
    handle.y = proj.y;
    handle.dragging = true;
  }
}

function mouseReleased() {
  if (handle.dragging) {
    handle.dragging = false;
    const nearest = nearestNode(handle.x, handle.y, nodes);
    handle.tx = nearest.x;
    handle.ty = nearest.y;
  }
}

// ---------- Geometrie ----------
function nearestNode(x, y, nodeList) {
  let best = nodeList[0],
      bestD = Infinity;
  for (let p of nodeList) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestPointOnSegments(px, py, segments) {
  let best = {
    x: segments[0].a.x,
    y: segments[0].a.y,
    t: 0,
    segIndex: 0,
    dist: Infinity,
  };
  for (let i = 0; i < segments.length; i++) {
    const { a, b } = segments[i];
    const proj = projectPointToSegment(px, py, a.x, a.y, b.x, b.y);
    if (proj.dist < best.dist)
      best = { x: proj.x, y: proj.y, t: proj.t, segIndex: i, dist: proj.dist };
  }
  return best;
}

function projectPointToSegment(px,py,ax,ay,bx,by) {
  const abx = bx - ax,
        aby = by - ay,
        apx = px - ax,
        apy = py - ay;
  const ab2 = abx * abx + aby * aby;
  let t = ab2 > 0 ? (apx * abx + apy * aby) / ab2 : 0;
  t = constrain(t, 0, 1);
  const x = ax + t * abx,
        y = ay + t * aby;
  return { x, y, t, dist: dist(px, py, x, y) };
}

// ---- Touch support (mobiel drag werkt hetzelfde als muis) ----
function touchStarted() {
  mousePressed();
  return false;
}

function touchMoved() {
  if (handle.dragging) {
    const p = nearestPointOnSegments(touchX, touchY, segs);
    handle.x = p.x;
    handle.y = p.y;
  }
  return false;
}

function touchEnded() {
  mouseReleased();
  return false;
}
