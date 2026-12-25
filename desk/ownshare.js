/* v152 · Dec 25, Chris: "where are my options to share them to other platforms… I need it readily available all the time".
   THE OWNER'S SHARE BUTTON in the public app. When the account that's signed in is the owner's, the dock gets a Share button beside
   Rooms (wide screens: the top row, after Admin) that opens the machine's own share screen (desk-socials.js): every video, one tap to
   TikTok, YouTube, X, Snapchat and more. Nobody else gets the button, and nobody else's phone downloads this file or that one:
   member.js brings it in only once the server has said the account is the owner's (body.is-owner), and signing out hides it. */
const V = '6c6d4c67', IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V3.8M7.8 7.6 12 3.4l4.2 4.2"/><path d="M8 10.5H6.2a1.7 1.7 0 0 0-1.7 1.7v6.6a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-6.6a1.7 1.7 0 0 0-1.7-1.7H16"/></svg>';
let P = null;
const load = () => P || (P = new Promise((ok, no) => { window.SOC_HOST = 'app'; window.SOC_ROOT = '../'; const s = document.createElement('script'); s.src = '../min/desk-socials.js?v=' + V; s.onload = ok; s.onerror = () => { P = null; s.remove(); no(); }; document.head.appendChild(s); }));
export async function open() { if (!document.body.classList.contains('is-owner')) return; try { await load(); await window.socOpen(); } catch (e) { } }
export function mount() { if (document.querySelector('.ownshare')) return;
  const st = document.createElement('style'); st.textContent = '.ownshare{display:none!important}.is-owner .tabs .ownshare{display:grid!important;order:49}.is-owner .nav-top .ownshare{display:inline-flex!important}'; document.head.appendChild(st);
  const mk = (html, lab) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ownshare'; b.innerHTML = html; b.setAttribute('aria-label', lab); b.addEventListener('click', open); return b; };
  const dock = document.querySelector('.tabs'), rooms = dock && dock.querySelector('.rooms-btn'); if (dock) dock.insertBefore(mk(IC + 'Share', 'Share the videos'), rooms || null);
  const top = document.querySelector('.nav-top'); if (top) top.appendChild(mk('Share', 'Share the videos'));
  dispatchEvent(new Event('resize'));   /* the dock measures its gold pill again: there's one more button on it */
  if (/[?&]socials=1/.test(location.search)) open(); }
