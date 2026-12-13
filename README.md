<p align="center">
  <img src="images/icon.png" alt="uSozluk Icon" width="128">
</p>

<h1 align="center">uSozluk</h1>

With uSozluk, you can block users, titles, and entries, view images within entries through a gallery preview, and auto-click "continue reading" buttons. All changes are applied instantly; giving you full control over your topic lists, entry pages, user profiles, and links/images.

## Install

- [Chrome Web Store](https://chromewebstore.google.com/detail/igblepkjbdkflahkbjebobenplojogfm)
- [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/mmfomenpccnkidpnlfcdfigbcjifejjl)
- [Firefox Add-on](https://addons.mozilla.org/en-US/firefox/addon/usozluk/)

## Features

- **Mobile Support:** Use uSozluk on all Chromium-based/Firefox-based browsers (via Quetta Browser/Firefox Mobile).
- **Block Users, Titles, and Entries:** Removes blocked content from the DOM.
- **Profile Page Integration:** Block/unblock users directly from their profile pages.
- **Quick Block Buttons:** Adds ✕ block buttons next to usernames, titles, and entries. Choose always visible, show on hover, or hidden from the popup or options page. Touch devices always get large, accessible buttons.
- **Context Menu:** Right-click a topic, entry, author, or profile for block, unblock, and share actions.
- **Master Toggle:** Enable or disable all filtering from the options page header or the popup.
- **Remote Subscriptions:** Subscribe to JSON blocklist URLs. New URLs are validated before saving; conditional requests (ETag / Last-Modified) skip unchanged lists and failed syncs keep the last good data. Import and export subscription URLs as JSON.
- **Auto-Sync:** Update subscriptions at configurable intervals; stale lists catch up on browser startup.
- **Manual & Bulk Update:** Update lists individually or all at once.
- **Live List Updates:** Blocking from the options page applies to open Ekşi Sözlük tabs immediately.
- **Universal Blocklist:** Pre-loaded community blocklist with 3,000+ users, available through the blocked users suggestion block.
- **Image Gallery:** Displays image links as thumbnails with a full-screen lightbox, swipe navigation on touch screens, download and open-original actions. Images load lazily as entries approach the viewport.
- **Smart Link Chips:** Converts external links into one-piece domain pills with a real favicon (link-icon fallback), link-text/URL tooltip, integrated copy button, and safe new-tab opening.
- **Auto-Expand:** Auto-clicks "continue reading" buttons.
- **Manage Your Lists:** Search, sort (A-Z / Z-A), export, import, merge, or clear block lists as JSON. Very large lists render in pages of 300 with load more.
- **Instant Feedback:** Toast notifications with undo for block actions, plus mobile-friendly confirm dialogs for list actions.
- **Customizable Interface:** Toggle features from the popup or options page, including block button mode and showing blocked items dimmed.
- **Meshranium Integration:** Send entries and word lists to SolidWriting and SolidSheets via Meshranium Connect (Rust, v2 protocol), from desktop or mobile, with a live connection status indicator. Meshranium Connect uses the nativeMessaging permission.
- **Share as Image:** Turn an entry into a clean quote card. Mobile uses the native share sheet; desktop copies the image or downloads it.
- **Performance:** Batched mutation processing, lazy galleries, cached universal lists and bounded list rendering keep long pages and mobile navigation responsive. A measured topic page processes in about 5 ms with 0–3 ms batches and no long tasks.
- **Multi-language:** Supports Turkish, English, German, Spanish, French, Brazilian Portuguese, Russian, Arabic, Japanese, Korean, and Simplified Chinese. Arabic uses a right-to-left layout.
- **Local & Private:** Runs locally on Ekşi Sözlük domains. No tracking, no ads, and no uSozluk servers; remote lists are fetched only from the URLs you add.

## Development

The codebase is organized as two self-contained trees, `chromium/` and `firefox/`, differing only in the browser namespace (`chrome.*` / `browser.*`). The content script is a small loader that imports ES modules from `modules/` (core, features, data, integrations). A GitHub Actions workflow releases both trees on version tags and a sync check fails any PR where the trees drift apart.

## Disclaimer

This extension is not affiliated with or endorsed by Ekşi Sözlük.
