import { i18n } from "../core/i18n.js";

let currentImages = [];
let currentIndex = 0;
let lightboxEl = null;

function updateLightboxImage() {
  if (currentImages.length === 0) return;
  const src = currentImages[currentIndex];
  const img = lightboxEl?.querySelector("#eksi-lightbox-img");
  const counter = lightboxEl?.querySelector(".lightbox-counter");
  const download = lightboxEl?.querySelector(".lightbox-download");
  const original = lightboxEl?.querySelector(".lightbox-original");
  if (!img || !counter) return;
  if (download) {
    download.href = src;
    try {
      download.download =
        decodeURIComponent(new URL(src).pathname.split("/").pop() || "") ||
        "image";
    } catch {
      download.download = "image";
    }
  }
  if (original) original.href = src;
  img.src = src;
  img.style.opacity = "0.5";
  const tempImg = new Image();
  tempImg.onload = () => {
    img.style.opacity = "1";
  };
  tempImg.onerror = () => {
    img.style.opacity = "1";
  };
  tempImg.src = src;
  counter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
}

function closeLightbox() {
  lightboxEl.style.display = "none";
  currentImages = [];
}

function navigateLightbox(direction) {
  currentIndex += direction;
  if (currentIndex < 0) currentIndex = currentImages.length - 1;
  if (currentIndex >= currentImages.length) currentIndex = 0;
  updateLightboxImage();
}

export function openLightbox(images, startIndex = 0) {
  currentImages = images;
  currentIndex = startIndex;
  updateLightboxImage();
  lightboxEl.style.display = "flex";
}

export function initLightbox() {
  if (document.getElementById("eksi-lightbox")) return;

  lightboxEl = document.createElement("div");
  lightboxEl.id = "eksi-lightbox";
  lightboxEl.innerHTML = `
      <div class="lightbox-close">&times;</div>
      <div class="lightbox-toolbar">
        <a class="lightbox-action lightbox-download" download>&#11015;</a>
        <a class="lightbox-action lightbox-original" target="_blank" rel="noopener noreferrer">&#8599;</a>
      </div>
      <div id="eksi-lightbox-content">
          <button class="lightbox-nav lightbox-prev">&#10094;</button>
          <img id="eksi-lightbox-img" src="" alt="">
          <button class="lightbox-nav lightbox-next">&#10095;</button>
      </div>
      <div class="lightbox-counter"></div>
  `;
  document.body.appendChild(lightboxEl);
  lightboxEl.querySelector(".lightbox-download").title = i18n("btn_download");
  lightboxEl.querySelector(".lightbox-original").title =
    i18n("btn_open_original");

  lightboxEl.querySelector(".lightbox-close").onclick = closeLightbox;
  lightboxEl.querySelector(".lightbox-prev").onclick = (e) => {
    e.stopPropagation();
    navigateLightbox(-1);
  };
  lightboxEl.querySelector(".lightbox-next").onclick = (e) => {
    e.stopPropagation();
    navigateLightbox(1);
  };
  let touchStartX = 0;
  let touchStartY = 0;
  let suppressClick = false;

  lightboxEl.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      suppressClick = false;
    },
    { passive: true },
  );

  lightboxEl.addEventListener(
    "touchend",
    (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        suppressClick = true;
        navigateLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );

  lightboxEl.onclick = (e) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (e.target === lightboxEl || e.target.id === "eksi-lightbox-content")
      closeLightbox();
  };

  document.addEventListener("keydown", (e) => {
    if (lightboxEl.style.display === "flex") {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft")
        lightboxEl.querySelector(".lightbox-prev").click();
      if (e.key === "ArrowRight")
        lightboxEl.querySelector(".lightbox-next").click();
    }
  });
}
