// ==UserScript==
// @name         uSozluk - block & tweaks for ekşi sözlük
// @namespace    https://github.com/berkaygediz/uSozluk
// @version      3.0.0.0
// @description  block users, topics & entries on ekşi sözlük. features auto-expand, image previews and interface customization.
// @author       berkaygediz
// @match        *://eksisozluk.com/*
// @match        *://*.eksisozluk.com/*
// @match        *://eksisozluk.net/*
// @match        *://eksisozluk.org/*
// @match        *://eksisozluk2023.com/*
// @match        *://eksisozluk2024.com/*
// @match        *://eksisozluk2025.com/*
// @match        *://eksisozluk1923.com/*
// @match        *://eksi.is/*
// @match        *://eksi.so/*
// @match        *://soz.lk/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      *
// @license      Apache-2.0
// @homepageURL  https://github.com/berkaygediz/uSozluk
// @supportURL  https://github.com/berkaygediz/uSozluk/issues
// ==/UserScript==

(async () => {
  try {
    await import(browser.runtime.getURL("modules/main.js"));
  } catch (e) {
    console.error("uSozluk: module load failed:", e);
  }
})();
