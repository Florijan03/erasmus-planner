// The colour theme a Student picked in the ≡ menu: light, dark, or (with no
// choice stored) the phone's own setting. Kept on this device only.
// (The phone's status bar keeps following the phone's own setting: React
// manages those meta tags, so they are left alone.)
export const THEME_KEY = "tema";

// Runs in <head> before the page is drawn, so a chosen theme never flashes.
// It also marks the app opened from the home screen (data-display="app"), which
// has a tab bar instead of the ≡ menu of the browser.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}try{if(navigator.standalone||matchMedia("(display-mode: standalone)").matches)document.documentElement.dataset.display="app"}catch(e){}`;
