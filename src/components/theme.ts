// The colour theme a Student picked in the ≡ menu: light, dark, or (with no
// choice stored) the phone's own setting. Kept on this device only.
// (The phone's status bar keeps following the phone's own setting: React
// manages those meta tags, so they are left alone.)
export const THEME_KEY = "tema";

// Runs in <head> before the page is drawn, so a chosen theme never flashes.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
