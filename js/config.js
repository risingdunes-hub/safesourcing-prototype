/* Build settings. Change PUBLIC_BUILD to true only for a public release:
   it removes sample records, drafts and future-dated events from every page. */
window.SS_CONFIG = {
  PUBLIC_BUILD: false,
  DATA_URL: 'data/events.json',
  ARCHIVE_PAGE_SIZE: 24,
  HERO_HOLD_MS: 7000,      // each photograph holds 7 s, then crossfades for 1 s
  IMPACT_ROTATE_MS: 12000
};
document.documentElement.className = (document.documentElement.className + ' js').trim();
