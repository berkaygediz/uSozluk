import { i18n } from "../core/i18n.js";
import { sendMessage } from "../core/utils.js";
import { tldSet } from "../data/tlds.js";
import { openLightbox } from "./lightbox.js";

function getMainDomain(url) {
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname.replace(/^www\./, "");
    const parts = hostname.split(".");
    if (parts.length >= 3 && tldSet.has(parts.slice(-2).join("."))) {
      return parts.slice(-3).join(".");
    }
    return parts.slice(-2).join(".");
  } catch (e) {
    return "link";
  }
}

async function resolveImageLink(originalLink) {
  const href = originalLink.href;
  if (href.match(/\.(jpeg|jpg|gif|png|webp)$/i)) {
    return href;
  }
  if (href.includes("soz.lk")) {
    const response = await sendMessage({ action: "fetchUrl", url: href });
    return response?.imageUrl || null;
  }
  return null;
}

let imageObserver = null;
let queuedEntries = new WeakSet();

function ensureImageObserver() {
  if (imageObserver || typeof IntersectionObserver === "undefined") {
    return imageObserver;
  }
  imageObserver = new IntersectionObserver(
    (entries) => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        imageObserver.unobserve(item.target);
        queuedEntries.delete(item.target);
        processEntryImagesNow(item.target);
      }
    },
    { rootMargin: "250px 0px" },
  );
  return imageObserver;
}

export function processEntryImages(entry) {
  if (
    !entry ||
    entry.classList.contains("gallery-processed") ||
    queuedEntries.has(entry)
  ) {
    return;
  }
  if (typeof IntersectionObserver === "undefined") {
    processEntryImagesNow(entry);
    return;
  }
  queuedEntries.add(entry);
  ensureImageObserver()?.observe(entry);
}

function processEntryImagesNow(entry) {
  if (entry.classList.contains("gallery-processed")) return;
  entry.classList.add("gallery-processed");

  const contentDiv = entry.querySelector(".content");
  if (!contentDiv) return;

  const links = Array.from(contentDiv.querySelectorAll("a.url"));
  const imageLinks = [];
  const externalLinks = [];

  links.forEach((link) => {
    if (
      link.href.match(/\.(jpeg|jpg|gif|png|webp)$/i) ||
      link.href.includes("soz.lk")
    ) {
      imageLinks.push(link);
    } else {
      if (!link.dataset.galleryProcessed) {
        externalLinks.push(link);
      }
    }
  });

  if (imageLinks.length > 0 || externalLinks.length > 0) {
    const galleryContainer = document.createElement("div");
    galleryContainer.className = "entry-gallery-top";
    contentDiv.prepend(galleryContainer);

    const entryImages = [];

    const imageContainer = document.createElement("div");
    imageContainer.className = "entry-images-container";

    imageLinks.forEach((link) => {
      if (link.dataset.galleryProcessed === "true") return;
      link.dataset.galleryProcessed = "true";

      resolveImageLink(link).then((realImgUrl) => {
        if (!document.body.contains(link)) return;
        if (realImgUrl) {
          entryImages.push(realImgUrl);
          const img = document.createElement("img");
          img.src = realImgUrl;
          img.className = "gallery-thumb";
          img.loading = "lazy";
          img.alt = link.textContent.trim() || link.title || i18n("image_alt");
          img.onerror = () => img.remove();
          img.onclick = () =>
            openLightbox(entryImages, entryImages.indexOf(realImgUrl));
          imageContainer.appendChild(img);
        }
      });
    });

    if (imageLinks.length > 0) galleryContainer.appendChild(imageContainer);

    if (externalLinks.length > 0) {
      const linkStrip = document.createElement("div");
      linkStrip.className = "entry-link-strip";

      externalLinks.forEach((link) => {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        const domain = getMainDomain(link.href);
        const wrap = document.createElement("span");
        wrap.className = "link-chip-wrap";

        const icon = document.createElement("span");
        icon.className = "link-chip-icon";
        const fallback = document.createElement("span");
        fallback.className = "link-chip-icon-fallback";
        fallback.innerHTML =
          '<svg viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4a5 5 0 0 0 0-10z"></path></svg>';
        const favicon = document.createElement("img");
        favicon.className = "link-chip-favicon";
        favicon.alt = "";
        favicon.loading = "lazy";
        favicon.decoding = "async";
        favicon.referrerPolicy = "no-referrer";
        try {
          favicon.src = new URL(link.href).origin + "/favicon.ico";
        } catch {}
        favicon.addEventListener("load", () => {
          fallback.style.display = "none";
          favicon.style.display = "block";
        });
        favicon.addEventListener("error", () => favicon.remove());
        icon.append(fallback, favicon);

        const chip = document.createElement("a");
        chip.href = link.href;
        chip.target = "_blank";
        chip.rel = "noopener noreferrer";
        chip.className = "link-chip";
        chip.innerText = domain;
        const linkText = link.textContent.trim();
        chip.title =
          linkText && linkText !== link.href
            ? `${linkText} — ${link.href}`
            : link.href;
        chip.setAttribute("aria-label", chip.title);

        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "link-chip-copy";
        copy.title = i18n("btn_copy_link");
        copy.innerHTML =
          '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"></path></svg>';
        let resetTimer = null;
        copy.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            await navigator.clipboard.writeText(link.href);
            copy.innerHTML =
              '<svg viewBox="0 0 24 24"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"></path></svg>';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
              copy.innerHTML =
                '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"></path></svg>';
            }, 1200);
          } catch {}
        });

        wrap.append(icon, chip, copy);
        linkStrip.appendChild(wrap);
        link.dataset.galleryProcessed = "true";
      });
      galleryContainer.appendChild(linkStrip);
    }
  }
}
