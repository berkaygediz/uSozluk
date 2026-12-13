const CONTENT_STYLES = `
  .block-x-btn { cursor: pointer; color: #999; display: inline-flex; align-items: center; justify-content: center; width:16px; height:16px; margin-left: 12px; vertical-align: middle; transition: color 0.2s; user-select: none; flex-shrink: 0; }
  .block-x-btn:hover { color: #d32f2f; }
  .block-x-btn svg { width: 100%; height: 100%; fill: currentColor; display: block; }
  html.ukick-buttons-hover .block-x-btn { opacity: 0; visibility: hidden; transition: opacity 0.15s, visibility 0.15s; }
  html.ukick-buttons-hover .topic-list > li:hover .block-x-btn,
  html.ukick-buttons-hover li#entry-item:hover .block-x-btn,
  html.ukick-buttons-hover #entry-nick-container:hover .block-x-btn,
  html.ukick-buttons-hover .feedback:hover .block-x-btn { opacity: 1; visibility: visible; }
  @media (hover: none), (pointer: coarse) {
    html.ukick-buttons-hover .block-x-btn { opacity: 1; visibility: visible; }
  }
  .profile-block-status { display: inline-flex; align-items: center; margin-left: 10px; color: #fff; font-weight: bold; font-size: 11px; background: #e53935; padding: 3px 8px; border-radius: 12px; box-shadow: 0 2px 4px rgba(229, 57, 53, 0.3); text-transform: uppercase; letter-spacing: 0.5px; }
  .unblock-profile-btn { margin-left: 8px; cursor: pointer; color: #ffccbc; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; background: rgba(0,0,0,0.2); border-radius: 50%; padding: 2px; transition: background 0.2s; }
  .unblock-profile-btn:hover { background: rgba(0,0,0,0.4); color: #fff; }
  .unblock-profile-btn svg { width: 100%; height: 100%; fill: currentColor; display: block; }
  .profile-block-btn { display: inline-flex; align-items: center; margin-left: 10px; color: #fff; font-weight: bold; font-size: 11px; background: #333; padding: 3px 8px; border-radius: 12px; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px; transition: background 0.2s; }
  .profile-block-btn:hover { background: #e53935; }
  .topic-list > li { display: flex !important; justify-content: space-between !important; align-items: center !important; width: 100% !important; }
  .topic-list li.blocked-item, #entry-item-list li.blocked-item { display: none !important; }
  html.ukick-show-blocked .topic-list li.blocked-item { display: flex !important; opacity: 0.55; }
  html.ukick-show-blocked li#entry-item.blocked-item { display: block !important; opacity: 0.55; }
  html.ukick-show-blocked .block-x-btn { opacity: 1; visibility: visible; }
  .topic-list > li > a { flex-grow: 1; margin-right: 10px; white-space: normal; }
  .topic-list > li .topic-block-btn { margin-left: 0; font-size: 16px; width: 20px; height: 20px; }
  .feedback .block-x-btn { margin-left: 10px; }
  #entry-nick-container .block-x-btn { margin-left: 5px; }

  .entry-gallery-top { margin-bottom: 15px; padding: 10px; background: #f9f9f9; border: 1px solid #eee; border-radius: 5px; display: flex; flex-direction: column; gap: 10px; }
  .entry-images-container { display: flex; overflow-x: auto; gap: 8px; width: 100%; padding-bottom: 5px; }
  .entry-images-container::-webkit-scrollbar { height: 6px; background: #e0e0e0; border-radius: 4px; }
  .entry-images-container:hover::-webkit-scrollbar { background: #d0d0d0; }
  .gallery-thumb { flex-shrink: 0; width: 80px; height: 80px; object-fit: cover; border-radius: 4px; cursor: pointer; border: 2px solid transparent; transition: border-color 0.2s; background: #eee; }
  .gallery-thumb:hover { border-color: #81c784; }
  .entry-link-strip { display: flex; overflow-x: auto; gap: 8px; width: 100%; padding-bottom: 5px; }
  .entry-link-strip::-webkit-scrollbar { height: 8px; background: #e0e0e0; border-radius: 4px; }
  .entry-link-strip:hover::-webkit-scrollbar { background: #d0d0d0; }
  .link-chip-wrap { display: inline-flex; align-items: center; flex-shrink: 0; background: #e0e0e0; color: #333; border: 1px solid #d6d6d6; border-radius: 20px; overflow: hidden; transition: background 0.2s, border-color 0.2s; }
  .link-chip-wrap:hover { background: #e0e7ff; border-color: #c7d2fe; }
  .link-chip { display: inline-flex; align-items: center; color: inherit; padding: 4px 6px 4px 0; white-space: nowrap; text-decoration: none !important; font-size: 12px; font-weight: 500; }
  .link-chip:hover { color: #4338ca; }
  .link-chip-icon { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; margin-left: 4px; color: #666; flex-shrink: 0; }
  .link-chip-icon-fallback { width: 100%; height: 100%; display: inline-flex; align-items: center; justify-content: center; }
  .link-chip-icon svg { width: 15px; height: 15px; fill: currentColor; display: block; }
  .link-chip-favicon { display: none; width: 16px; height: 16px; object-fit: contain; border-radius: 3px; }
  .link-chip-copy { border: 0; background: transparent; color: #666; width: 28px; min-height: 26px; padding: 0; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; align-self: stretch; flex-shrink: 0; }
  .link-chip-copy svg { width: 14px; height: 14px; fill: currentColor; display: block; }
  .link-chip-copy:hover { background: #c7d2fe; color: #4338ca; }

  #usozluk-context-menu { position: fixed; z-index: 2147483647; min-width: 190px; max-width: 280px; padding: 4px; background: #242424; border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); display: none; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  #usozluk-context-menu button { display: block; width: 100%; text-align: left; border: 0; background: transparent; color: #eee; padding: 8px 10px; border-radius: 4px; font-size: 13px; cursor: pointer; }
  #usozluk-context-menu button:hover { background: #333; color: #fff; }


  #eksi-lightbox { display: none; position: fixed; z-index: 9999; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.9); flex-direction: column; align-items: center; justify-content: center; cursor: default; }
  #eksi-lightbox #eksi-lightbox-content { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  #eksi-lightbox #eksi-lightbox-img { max-width: 95%; max-height: 90%; object-fit: contain; box-shadow: 0 0 20px rgba(0,0,0,0.5); background: #000; }
  #eksi-lightbox .lightbox-nav { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.2); color: white; border: none; font-size: 40px; padding: 20px 30px; cursor: pointer; user-select: none; transition: background 0.3s; }
  #eksi-lightbox .lightbox-nav:hover { background: rgba(255,255,255,0.4); }
  #eksi-lightbox .lightbox-prev { left: 10px; }
  #eksi-lightbox .lightbox-next { right: 10px; }
  #eksi-lightbox .lightbox-close { position: absolute; top: 20px; right: 30px; color: #f1f1f1; font-size: 40px; font-weight: bold; cursor: pointer; }
  #eksi-lightbox .lightbox-toolbar { position: absolute; top: 24px; left: 24px; display: flex; gap: 8px; z-index: 2; }
  #eksi-lightbox .lightbox-action { width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.18); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 20px; text-decoration: none; }
  #eksi-lightbox .lightbox-action:hover { background: rgba(255,255,255,0.35); }
  #eksi-lightbox .lightbox-counter { position: absolute; bottom: 20px; color: #ccc; font-size: 16px; }

  @media (max-width: 768px), (pointer: coarse) {
    .block-x-btn { width: 24px; height: 24px; margin-left: 8px; }
    .topic-list > li .topic-block-btn { width: 26px; height: 26px; }
    .profile-block-btn, .profile-block-status { font-size: 12px; padding: 4px 10px; }
    .entry-gallery-top { padding: 8px; }
    .gallery-thumb { width: 96px; height: 96px; }
    .link-chip { padding: 8px 6px 8px 0; font-size: 13px; }
    .link-chip-icon { width: 32px; height: 32px; margin-left: 6px; }
    .link-chip-icon svg { width: 18px; height: 18px; }
    .link-chip-favicon { width: 18px; height: 18px; }
    .link-chip-copy { width: 38px; min-height: 36px; }
    .link-chip-copy svg { width: 16px; height: 16px; }
    .entry-images-container, .entry-link-strip { -webkit-overflow-scrolling: touch; }
    #eksi-lightbox .lightbox-toolbar { top: calc(12px + env(safe-area-inset-top)); left: 12px; }
    #eksi-lightbox .lightbox-action { width: 48px; height: 48px; font-size: 22px; }
    #eksi-lightbox .lightbox-nav { font-size: 30px; padding: 16px 18px; }
    #eksi-lightbox .lightbox-close { top: calc(12px + env(safe-area-inset-top)); right: 16px; }
    #eksi-lightbox .lightbox-counter { bottom: calc(16px + env(safe-area-inset-bottom)); }
  }
`;

export function injectContentStyles() {
  if (document.getElementById("usozluk-content-styles")) return;
  const styleEl = document.createElement("style");
  styleEl.id = "usozluk-content-styles";
  styleEl.textContent = CONTENT_STYLES;
  document.head.appendChild(styleEl);
}
