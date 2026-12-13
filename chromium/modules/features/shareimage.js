import { i18n } from "../core/i18n.js";
import { isMobilePlatform, showToast } from "../core/utils.js";

const WIDTH = 1080;
const PAD = 100;
const CONTENT_W = WIDTH - PAD * 2;

const TITLE_FONT = "700 52px Arial, Helvetica, sans-serif";
const TITLE_LH = 64;
const AUTHOR_FONT = "400 26px Arial, Helvetica, sans-serif";
const BODY_FONT = "400 32px Arial, Helvetica, sans-serif";
const BODY_LH = 44;
const FOOTER_FONT = "400 24px Arial, Helvetica, sans-serif";

const MIN_HEIGHT = 900;

function wrapText(ctx, text, maxWidth, font) {
  ctx.font = font;
  const lines = [];
  for (const paragraph of String(text).split(/\n+/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
        continue;
      }
      let chunk = "";
      for (const ch of word) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      line = chunk;
    }
    if (line) lines.push(line);
  }
  return lines;
}

function renderCard(title, author, body, entryId) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  const titleLines = wrapText(ctx, title || "", CONTENT_W, TITLE_FONT);
  const bodyLines = wrapText(ctx, body || "", CONTENT_W, BODY_FONT);

  const titleBlock = titleLines.length * TITLE_LH;
  const bodyBlock = bodyLines.length * BODY_LH;
  const height = Math.max(
    MIN_HEIGHT,
    PAD + titleBlock + 20 + 36 + 50 + bodyBlock + 60 + 1 + 40 + PAD,
  );

  canvas.width = WIDTH;
  canvas.height = height;

  ctx.fillStyle = "#161616";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "left";
  ctx.font = TITLE_FONT;
  ctx.fillStyle = "#f5f5f5";
  let y = PAD + TITLE_LH;
  for (const line of titleLines) {
    ctx.fillText(line, PAD, y);
    y += TITLE_LH;
  }

  ctx.font = AUTHOR_FONT;
  ctx.fillStyle = "#b8b8b8";
  if (author) ctx.fillText(`@${author}`, PAD, y + 16);
  y += 16 + 60;

  ctx.font = BODY_FONT;
  ctx.fillStyle = "#ededed";
  for (const line of bodyLines) {
    ctx.fillText(line, PAD, y);
    y += BODY_LH;
  }

  const footerY = height - PAD;

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.moveTo(PAD, footerY - 40);
  ctx.lineTo(WIDTH - PAD, footerY - 40);
  ctx.stroke();

  ctx.font = FOOTER_FONT;
  ctx.fillStyle = "#8d8d8d";
  const left = entryId ? `ekşi sözlük - ${entryId}` : "ekşi sözlük";
  ctx.fillText(left, PAD, footerY);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffc503";
  ctx.fillText("uSozluk", WIDTH - PAD, footerY);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("image failed"));
    }, "image/png");
  });
}

export async function shareEntryAsImage(entry) {
  try {
    const title =
      document.querySelector("#title")?.textContent.trim() ||
      document.title.replace(/ - ekşi sözlük.*$/i, "").trim();
    const author = entry.getAttribute("data-author") || "";
    const entryId = entry.getAttribute("data-id") || "";
    const body = entry.querySelector(".content")?.innerText.trim() || "";
    if (!body) return;

    const blob = await renderCard(title, author, body, entryId);
    const file = new File([blob], "usozluk-entry.png", { type: "image/png" });

    if (
      isMobilePlatform() &&
      navigator.canShare?.({ files: [file] }) &&
      navigator.share
    ) {
      try {
        await navigator.share({
          files: [file],
          title: `uSozluk · ${title}`,
        });
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }

    if (
      !isMobilePlatform() &&
      navigator.clipboard?.write &&
      window.ClipboardItem
    ) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        showToast(i18n("share_image_copied"));
        return;
      } catch {}
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "usozluk-entry.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(i18n("share_image_saved"));
  } catch (e) {
    console.error("uSozluk:", e);
    showToast(i18n("share_image_failed"));
  }
}
