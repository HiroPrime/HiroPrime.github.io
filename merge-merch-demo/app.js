// Client-side demo. No network. A few pairs use saved merges; every other pair
// is mixed here on a canvas. The credit line is part of every merged design.

const LABEL = "AI generated art - original vision by BasicHiro";
const LINE1 = "AI generated art -";
const LINE2 = "original vision by BasicHiro";

const PREMADE = {
  "apple|cupcake|basic": "images/merges/apple-cupcake-basic.png",
  "apple|cupcake|experimental": "images/merges/apple-cupcake-experimental.png",
  "bird|donut|basic": "images/merges/bird-donut-basic.png",
  "bird|donut|experimental": "images/merges/bird-donut-experimental.png",
  "scoops|skull|basic": "images/merges/skull-scoops-basic.png",
  "scoops|skull|experimental": "images/merges/skull-scoops-experimental.png",
  "headphones|peaks|basic": "images/merges/peaks-headphones-basic.png",
  "headphones|peaks|experimental": "images/merges/peaks-headphones-experimental.png",
};

const DURATION = 3200;
const PHRASES = [
  [0, "Looking at both pictures…"],
  [0.34, "Pushing the colors together…"],
  [0.67, "Almost got it…"],
];

const EMPTY_SRC =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

const picks = [null, null];
let active = 0;
let style = "basic";
let busy = false;
let blobUrl = null;

const slots = [...document.querySelectorAll(".slot")];
const tiles = [...document.querySelectorAll(".tile")];
const mergeBtn = document.getElementById("merge");
const progress = document.getElementById("progress");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const result = document.getElementById("result");
const designImg = document.getElementById("design-img");
const printImgs = [...document.querySelectorAll(".print img")];
const garmentSvgs = [...document.querySelectorAll(".garment svg")];

function pairKey(a, b, mode) {
  const [x, y] = [a, b].slice().sort();
  return `${x}|${y}|${mode}`;
}

function sourceImg(id) {
  return document.querySelector(`.tile[data-id="${id}"] img`);
}

function hideResult() {
  result.hidden = true;
  progress.hidden = true;
}

function render() {
  slots.forEach((btn, i) => {
    const id = picks[i];
    btn.setAttribute("aria-pressed", String(i === active));
    const img = btn.querySelector("img");
    const empty = btn.querySelector(".empty");
    if (!id) {
      img.hidden = true;
      img.src = EMPTY_SRC;
      empty.hidden = false;
      btn.setAttribute("aria-label", `Picture ${i + 1}`);
      return;
    }
    const src = sourceImg(id);
    img.src = src.currentSrc || src.src;
    img.hidden = false;
    img.alt = "";
    empty.hidden = true;
    const name = src.closest(".tile").querySelector(".name").textContent;
    btn.setAttribute("aria-label", `Picture ${i + 1}, ${name}`);
  });

  tiles.forEach((tile) => {
    const which = picks.indexOf(tile.dataset.id);
    tile.setAttribute("aria-pressed", String(which !== -1));
    const badge = tile.querySelector(".badge");
    if (which === -1) {
      badge.hidden = true;
      badge.textContent = "";
    } else {
      badge.hidden = false;
      badge.textContent = String(which + 1);
    }
  });

  mergeBtn.disabled = busy || !picks[0] || !picks[1];
  mergeBtn.textContent = busy ? "Merging…" : "Merge";
}

function choose(id) {
  if (busy) return;
  const at = picks.indexOf(id);
  if (at === active) {
    picks[active] = null;
  } else if (at !== -1) {
    const previous = picks[active];
    picks[active] = id;
    picks[at] = previous === id ? null : previous;
  } else {
    picks[active] = id;
  }
  if (!picks[0]) active = 0;
  else if (!picks[1]) active = 1;
  hideResult();
  render();
}

slots.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (busy) return;
    active = Number(btn.dataset.slot);
    render();
  });
});

tiles.forEach((tile) => {
  tile.addEventListener("click", () => choose(tile.dataset.id));
});

document.querySelectorAll(".modes button").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (busy) return;
    style = btn.dataset.style;
    document.querySelectorAll(".modes button").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === btn));
    });
    hideResult();
  });
});

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

let progressToken = 0;

function runProgress() {
  const token = ++progressToken;
  progress.hidden = false;
  progressFill.style.width = "0%";
  const start = performance.now();
  return new Promise((resolve) => {
    function frame(now) {
      if (token !== progressToken) return;
      const t = Math.min(1, (now - start) / DURATION);
      progressFill.style.width = `${t * 100}%`;
      let phrase = PHRASES[0][1];
      for (const [at, text] of PHRASES) {
        if (t >= at) phrase = text;
      }
      progressText.textContent = phrase;
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("missing image"));
    img.src = src;
  });
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawLabel(ctx, size) {
  const bar = Math.round(size * 0.16);
  const top = size - bar;
  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, top, size, bar);
  ctx.fillStyle = "#ff4f9a";
  ctx.fillRect(0, top, size, Math.max(4, Math.round(size * 0.008)));
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const fontSize = Math.round(size * 0.04);
  ctx.font = `600 ${fontSize}px sans-serif`;
  ctx.fillText(LINE1, size / 2, top + bar * 0.36);
  ctx.fillText(LINE2, size / 2, top + bar * 0.72);
}

function canvasMerge(idA, idB, mode) {
  const size = 800;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgA = sourceImg(idA);
  const imgB = sourceImg(idB);
  ctx.drawImage(imgA, 0, 0, size, size);

  if (mode === "basic") {
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const o = off.getContext("2d");
    o.drawImage(imgB, 0, 0, size, size);
    o.globalCompositeOperation = "destination-in";
    const fade = o.createLinearGradient(size * 0.3, 0, size * 0.7, 0);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    o.fillStyle = fade;
    o.fillRect(0, 0, size, size);
    ctx.drawImage(off, 0, 0);
  } else {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.drawImage(imgB, 0, 0, size, size);
    ctx.restore();

    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const o = off.getContext("2d");
    o.drawImage(imgB, 0, 0, size, size);
    const data = o.getImageData(0, 0, size, size);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      px[i] = b;
      px[i + 1] = r;
      px[i + 2] = g;
    }
    o.putImageData(data, 0, 0);
    o.globalCompositeOperation = "destination-in";
    o.beginPath();
    o.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2);
    o.fill();
    ctx.drawImage(off, 0, 0);

    ctx.save();
    ctx.beginPath();
    for (let x = -size; x < size * 2; x += 100) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 34, 0);
      ctx.lineTo(x + 34 - size, size);
      ctx.lineTo(x - size, size);
      ctx.closePath();
    }
    ctx.clip();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(imgB, 0, 0, size, size);
    ctx.restore();

    const inset = Math.round(size * 0.28);
    const ix = size * 0.06;
    const iy = size * 0.06;
    roundedRect(ctx, ix, iy, inset, inset, 24);
    ctx.save();
    ctx.clip();
    ctx.drawImage(imgA, ix, iy, inset, inset);
    ctx.restore();
    ctx.strokeStyle = "#16141c";
    ctx.lineWidth = 10;
    roundedRect(ctx, ix, iy, inset, inset, 24);
    ctx.stroke();
  }

  drawLabel(ctx, size);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = URL.createObjectURL(blob);
      resolve(blobUrl);
    }, "image/png");
  });
}

async function prepare(idA, idB, mode) {
  const saved = PREMADE[pairKey(idA, idB, mode)];
  if (saved) {
    try {
      await loadImage(saved);
      return saved;
    } catch (_err) {
      // Saved file missing: mix on the canvas instead.
    }
  }
  const a = sourceImg(idA);
  const b = sourceImg(idB);
  if (!a.complete) await a.decode();
  if (!b.complete) await b.decode();
  return canvasMerge(idA, idB, mode);
}

function showDesign(src) {
  const imgs = [designImg, ...printImgs];
  imgs.forEach((img) => {
    img.src = src;
    img.alt = LABEL;
  });
}

async function merge() {
  if (busy || !picks[0] || !picks[1]) return;
  busy = true;
  hideResult();
  render();
  try {
    const job = prepare(picks[0], picks[1], style);
    const [, src] = await Promise.all([runProgress(), job]);
    showDesign(src);
    try {
      await designImg.decode();
    } catch (_err) {
      // The picture is still shown if decode rejects after a successful load.
    }
    progressFill.style.width = "100%";
    progress.hidden = true;
    result.hidden = false;
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (_err) {
    progressToken += 1;
    progressText.textContent = "I couldn't mix those. Try another pair.";
    progress.hidden = false;
  } finally {
    busy = false;
    render();
  }
}

mergeBtn.addEventListener("click", () => {
  void merge();
});

document.getElementById("again").addEventListener("click", () => {
  picks[0] = null;
  picks[1] = null;
  active = 0;
  hideResult();
  render();
  document.getElementById("pick").scrollIntoView({ behavior: "smooth", block: "start" });
});

function paintGarments(color) {
  garmentSvgs.forEach((svg) => {
    svg.style.color = color;
  });
}

document.querySelectorAll(".swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    paintGarments(btn.dataset.color);
    document.querySelectorAll(".swatch").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === btn));
    });
    document.getElementById("custom-color").value = btn.dataset.color;
  });
});

document.getElementById("custom-color").addEventListener("input", (event) => {
  paintGarments(event.target.value);
  document.querySelectorAll(".swatch").forEach((other) => {
    other.setAttribute("aria-pressed", "false");
  });
});

paintGarments("#17171c");
render();

// Keep the credit readable if a later edit drops the text node.
document.querySelectorAll(".credit").forEach((node) => {
  if (node.textContent !== LABEL) node.textContent = LABEL;
});
