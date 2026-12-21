(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const storedTheme = localStorage.getItem('ag-theme');
  if (storedTheme) root.dataset.theme = storedTheme;
  function updateThemeButton() {
    const dark = root.dataset.theme === 'dark';
    toggle.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
    toggle.querySelector('.theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('ag-theme', root.dataset.theme);
    updateThemeButton();
  });
  updateThemeButton();
  document.getElementById('year').textContent = new Date().getFullYear();

  const photos = Array.isArray(window.PHOTOS) ? window.PHOTOS : [];
  const grid = document.getElementById('photoGrid');
  const filters = document.getElementById('filters');
  const count = document.getElementById('photoCount');
  const dialog = document.getElementById('photoDialog');
  let activeFilter = 'All';

  const safe = value => value == null || value === '' ? '—' : String(value);
  function settingsMarkup(s = {}) {
    const fields = [
      ['ISO', s.iso], ['Shutter speed', s.shutter], ['Aperture', s.aperture],
      ['Focal length', s.focalLength], ['Exposure', s.exposure], ['White balance', s.whiteBalance]
    ].filter(x => x[1] != null && x[1] !== '');
    return fields.length ? fields.map(([k,v]) => `<div class="setting"><strong>${escapeHtml(v)}</strong><span>${escapeHtml(k)}</span></div>`).join('') :
      '<p class="small-note">Camera settings not available for this image.</p>';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
function card(photo, index) {
  const s = photo.settings || {};

  const chips = [
    ['ISO', s.iso],
    ['SS', s.shutter],
    ['Aperture', s.aperture],
    ['Focal length', s.focalLength],
    ['Exposure', s.exposure]
  ]
  .filter(x => x[1])
  .map(x => `<span>${escapeHtml(x[0])} ${escapeHtml(x[1])}</span>`)
  .join('');

  return `<article class="photo-card" data-index="${index}" tabindex="0" role="button" aria-label="Open ${escapeHtml(photo.title || 'photograph')}">
      <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt || photo.title || 'Photograph by Aditya Gupta')}" loading="lazy">
      <div class="photo-card-info"><h3>${escapeHtml(photo.title || 'Untitled photograph')}</h3><p>${escapeHtml([photo.location,photo.category].filter(Boolean).join(' · '))}</p>
      <div class="photo-settings">${chips || '<span>View photograph details ↗</span>'}</div></div></article>`;
  }
  function render() {
    const visible = photos.map((p,i)=>({...p,_index:i})).filter(p=>activeFilter==='All'||p.category===activeFilter);
    grid.innerHTML = visible.length ? visible.map(p=>card(p,p._index)).join('') :
      '<div class="empty-gallery"><span class="empty-mark">＋</span><h3>Your photographs go here.</h3><p>Add your images and details in photos.js. See PHOTO-GUIDE.md for instructions.</p></div>';
    count.textContent = `${visible.length} photograph${visible.length===1?'':'s'}`;
    grid.querySelectorAll('.photo-card').forEach(el=>{
      const open = () => openPhoto(photos[Number(el.dataset.index)]);
      el.addEventListener('click',open);
      el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
    });
  }
  function renderFilters() {
    const categories = ['All', ...new Set(photos.map(p=>p.category).filter(Boolean))];
    filters.innerHTML = categories.map(c=>`<button class="filter-btn ${c===activeFilter?'active':''}" type="button" data-filter="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
    filters.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{activeFilter=b.dataset.filter;renderFilters();render();}));
  }
  async function readExif(photo) {
    if (!window.exifr || !photo.src) return {};
    try {
      const d = await window.exifr.parse(photo.src, ['ISO','ExposureTime','FNumber','FocalLength','ExposureCompensation','WhiteBalance']);
      if (!d) return {};
      const shutter = d.ExposureTime ? (d.ExposureTime < 1 ? `1/${Math.round(1/d.ExposureTime)} s` : `${d.ExposureTime} s`) : undefined;
      return {
        iso: d.ISO,
        shutter,
        aperture: d.FNumber ? `f/${d.FNumber}` : undefined,
        focalLength: d.FocalLength ? `${d.FocalLength} mm` : undefined,
        exposure: d.ExposureCompensation != null ? `${d.ExposureCompensation} EV` : undefined
      };
    } catch (_) { return {}; }
  }
  async function openPhoto(photo) {
    if (!photo) return;
    const exif = await readExif(photo);
    const s = {...exif,...(photo.settings||{})};
    document.getElementById('dialogImage').src = photo.src;
    document.getElementById('dialogImage').alt = photo.alt || photo.title || 'Photograph';
    document.getElementById('dialogCategory').textContent = [photo.category,photo.location,photo.date].filter(Boolean).join(' · ');
    document.getElementById('dialogTitle').textContent = photo.title || 'Untitled photograph';
    document.getElementById('dialogCaption').textContent = photo.caption || '';
    document.getElementById('dialogSettings').innerHTML = settingsMarkup(s);
    if (!dialog.open) dialog.showModal();
  }
  document.getElementById('dialogClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  if (photos.length) { renderFilters(); render(); }
  else { count.textContent = 'No photographs added yet'; }
})();