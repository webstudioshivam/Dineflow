const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const NAV = [
  ['dashboard.html','nav_home',['owner','manager']],
  ['admin-menu.html','nav_menu',['owner','manager']],
  ['admin-tables.html','nav_tables',['owner','manager','waiter']],
  ['floor.html','nav_floor',['owner','manager','waiter']],
  ['kitchen.html','nav_kitchen',['owner','manager','kitchen','waiter']],
  ['admin-analytics.html','nav_analytics',['owner','manager']],
  ['admin-staff.html','nav_staff',['owner']],
  ['admin-settings.html','nav_settings',['owner']]
];
const dfSvg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:2px">${d}</svg>`;
const NAV_ICON = {
  'dashboard.html':'<path d="M3 11 12 3l9 8M5 10v10h14V10"/>',
  'admin-menu.html':'<path d="M7 14a4 4 0 1 1 1-8 4 4 0 0 1 8 0 4 4 0 1 1 1 8v6H7z"/>',
  'admin-tables.html':'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM19 19h1"/>',
  'floor.html':'<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  'kitchen.html':'<path d="M6 3v18M3 3v5a3 3 0 0 0 6 0V3M18 21V3c-4 2-4 10 0 11"/>',
  'admin-analytics.html':'<path d="M5 20v-7M12 20V4M19 20v-11"/>',
  'admin-staff.html':'<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-7 12-7 12 0M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6"/>',
  'admin-settings.html':'<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"/>',
};
const dfToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // yyyy-mm-dd
const dfDaysLeft = r => { if (!r || !r.paid_until) return null; return Math.round((Date.parse(r.paid_until + 'T00:00:00Z') - Date.parse(dfToday() + 'T00:00:00Z')) / 864e5); };
const dfLive = r => !!r && r.approval_status === 'approved' && r.is_active && (!r.paid_until || r.paid_until >= dfToday());

function renderNav(active, role){
  $('nav').innerHTML = NAV.filter(n => n[2].includes(role))
    .map(([h,k]) => `<a href="${h}" class="${h===active?'on':''}">${dfSvg(NAV_ICON[h])}${t(k)}</a>`).join('');
}

async function adminInit(active){
  const { data: { session } } = await dfClient.auth.getSession();
  if (!session) { location.href = 'login.html'; return null; }
  const { data: mem, error } = await dfClient.from('restaurant_members')
    .select('role, restaurants(id,name,slug,plan_id,is_active,paid_until,approval_status)').eq('user_id', session.user.id).limit(1);
  if (error || !mem.length) { location.href = 'dashboard.html'; return null; }
  const role = mem[0].role;
  if (!dfLive(mem[0].restaurants)) { location.href = 'dashboard.html'; return null; }
  const page = NAV.find(n => n[0] === active);
  if (page && !page[2].includes(role)) { location.href = 'kitchen.html'; return null; }
  if (window.dfLoadCurrency) await dfLoadCurrency(mem[0].restaurants.id); // restaurant's chosen currency
  renderNav(active, role);
  $('out').onclick = async () => { await dfClient.auth.signOut(); location.href = 'login.html'; };
  return { r: mem[0].restaurants, role };
}
