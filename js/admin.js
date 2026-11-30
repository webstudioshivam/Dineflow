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
const dfToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // yyyy-mm-dd
const dfLive = r => !!r && r.is_active && (!r.paid_until || r.paid_until >= dfToday());

function renderNav(active, role){
  $('nav').innerHTML = NAV.filter(n => n[2].includes(role))
    .map(([h,k]) => `<a href="${h}" class="${h===active?'on':''}">${t(k)}</a>`).join('');
}

async function adminInit(active){
  const { data: { session } } = await dfClient.auth.getSession();
  if (!session) { location.href = 'login.html'; return null; }
  const { data: mem, error } = await dfClient.from('restaurant_members')
    .select('role, restaurants(id,name,slug,plan_id,is_active,paid_until)').eq('user_id', session.user.id).limit(1);
  if (error || !mem.length) { location.href = 'dashboard.html'; return null; }
  const role = mem[0].role;
  if (!dfLive(mem[0].restaurants)) { location.href = 'dashboard.html'; return null; }
  const page = NAV.find(n => n[0] === active);
  if (page && !page[2].includes(role)) { location.href = 'kitchen.html'; return null; }
  renderNav(active, role);
  $('out').onclick = async () => { await dfClient.auth.signOut(); location.href = 'login.html'; };
  return { r: mem[0].restaurants, role };
}
