(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let current;
  const text = (id, value) => { $(id).textContent = value; };
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const defaultNavigation = [
    {id:'nav-home',label:'Home',url:'index.html',newTab:false},
    {id:'nav-research',label:'Research',url:'research.html',newTab:false},
    {id:'nav-about',label:'About',url:'index.html#about',newTab:false},
    {id:'nav-contact',label:'Contact',url:'index.html#contact',newTab:false}
  ];

  function safeURL(value, kind) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const url = value.trim();
    if (/[\u0000-\u001f\u007f]/.test(url)) return '';
    if (kind === 'image' && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(url)) return url;
    if (kind === 'file' && /^data:application\/pdf;base64,[a-z0-9+/=\s]+$/i.test(url)) return url;
    if (kind === 'link' && /^#[a-z][a-z0-9_.:-]*$/i.test(url)) return url;
    if (/^https?:\/\//i.test(url)) { try { const parsed = new URL(url); return parsed.username || parsed.password ? '' : parsed.href; } catch (_) { return ''; } }
    if (kind !== 'image' && kind !== 'file' && /^mailto:[^\s<>"?]+@[^\s<>"?]+(?:\?[^\s<>"\u0000-\u001f]*)?$/i.test(url)) return url;
    if (/^(?:\.?\.?\/)?[a-z0-9_~.-][a-z0-9_~./%+?=&#@-]*$/i.test(url) && !/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
    return '';
  }

  function validateContent(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('The content file must contain a JSON object.');
    if (!data.profile || typeof data.profile !== 'object' || Array.isArray(data.profile)) throw new Error('Add a profile to the content file.');
    const stringField = (obj, key, max = 20000) => {
      if (typeof obj[key] !== 'string') throw new Error(`The ${key} field must be text.`);
      if (obj[key].length > max) throw new Error(`The ${key} field is too long (maximum ${max.toLocaleString()} characters).`);
    };
    ['name','initials','role','headline','bio','location','email','github','availability','photo'].forEach((key) => stringField(data.profile, key, key === 'photo' ? 4500000 : key === 'bio' ? 20000 : 1000));
    if (data.profile.heroImage !== undefined) {
      stringField(data.profile,'heroImage',4500000);
      if (data.profile.heroImage && !safeURL(data.profile.heroImage,'image')) throw new Error('Use a valid main image URL or upload an image.');
    }
    if (!data.profile.name.trim()) throw new Error('Please add your name.');
    if (!data.profile.headline.trim()) throw new Error('Please add a headline.');
    if (data.profile.email && !/^[^\s<>"?@]+@[^\s<>"?@]+\.[^\s<>"?@]+$/.test(data.profile.email)) throw new Error('Please use a valid email address.');
    for (const [value, kind, label] of [[data.profile.github,'link','GitHub link'],[data.profile.photo,'image','profile image']]) {
      if (value && !safeURL(value, kind)) throw new Error(`Please use a valid URL for the ${label}.`);
    }
    const fields = {projects:['id','title','category','description','url','cover','image'],research:['id','title','category','description','url','cover','image'],updates:['id','title','date','body'],resources:['id','title','description','url']};
    for (const [group, keys] of Object.entries(fields)) {
      if (group === 'research' && data.research === undefined) continue;
      if (!Array.isArray(data[group]) || data[group].length > 100) throw new Error(`${group} must be a list of up to 100 entries.`);
      const ids = new Set();
      for (const entry of data[group]) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`Each ${group} entry must be an object.`);
        keys.forEach((key) => stringField(entry, key, key === 'image' ? 4500000 : key === 'url' && group === 'resources' ? 7500000 : 20000));
        if (!entry.id || ids.has(entry.id)) throw new Error(`Each ${group} entry needs a unique ID.`);
        ids.add(entry.id);
        if (!entry.title.trim()) throw new Error(`Each ${group} entry needs a title.`);
        if (group === 'projects' || group === 'research') {
          if (!['orbit','grid','terrain'].includes(entry.cover)) throw new Error('Choose an existing project cover.');
          if (entry.image && !safeURL(entry.image,'image')) throw new Error('Use a valid image URL or upload a PNG, JPEG, GIF, or WebP.');
        }
        if (group === 'updates' && (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(Date.parse(entry.date + 'T12:00:00Z')) || new Date(entry.date + 'T12:00:00Z').toISOString().slice(0,10) !== entry.date)) throw new Error('Each update needs a valid date.');
        if ('url' in entry && entry.url && !safeURL(entry.url,group === 'resources' ? 'file' : 'link')) throw new Error(`Use a valid link for ${entry.title}.`);
        if (group === 'resources' && !entry.url) throw new Error(`Upload a PDF or add a link for ${entry.title}.`);
      }
    }
    if (data.navigation !== undefined) {
      if (!Array.isArray(data.navigation) || data.navigation.length > 8) throw new Error('You can add up to eight menu headings.');
      const ids = new Set();
      for (const item of data.navigation) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Each menu heading must be an object.');
        stringField(item,'id',100); stringField(item,'label',60); stringField(item,'url',2000);
        if (!item.id || ids.has(item.id)) throw new Error('Each menu heading needs a unique ID.');
        ids.add(item.id);
        if (!item.label.trim()) throw new Error('Give each menu heading a name.');
        if (!safeURL(item.url,'link')) throw new Error(`Add a valid page or website link for ${item.label}.`);
        if (typeof item.newTab !== 'boolean') throw new Error('Choose whether each menu link opens in a new tab.');
      }
    }
    if (JSON.stringify(data).length > 15000000) throw new Error('Keep the content file under 15 MB. Link to larger files in your uploads folder.');
    return true;
  }

  const dateFormat = (date) => new Intl.DateTimeFormat('en', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(date + 'T12:00:00Z'));
  function art(project, index) {
    const image = safeURL(project.image,'image');
    if (image) return `<div class="project-art has-image"><img src="${escape(image)}" alt="" loading="lazy"></div>`;
    const shape = project.cover === 'orbit' ? '<div class="orbit-system"><i class="orbit-ring"></i><i class="orbit-ring"></i><i class="orbit-ring"></i><i class="orbit-sun"></i><i class="orbit-satellite"></i></div>' : project.cover === 'grid' ? '<div class="grid-shapes"><i></i><i></i><i></i><i></i></div>' : '<div class="terrain-shapes"></div>';
    return `<div class="project-art art-${escape(project.cover)}" aria-hidden="true">${shape}</div>`;
  }

  function pageHref(url) {
    if (!window.PORTFOLIO_PREVIEW_CONTENT) return url;
    const match = url.match(/^(?:\.\/)?(index|research)\.html(#[a-z0-9_.:-]+)?$/i);
    if (!match) return url;
    return '?page=' + (match[1].toLowerCase() === 'research' ? 'research' : 'home') + (match[2] || '');
  }

  function renderNavigation() {
    const nav = $('site-nav');
    if (!nav) return;
    nav.innerHTML = (current.navigation || defaultNavigation).map((item) => {
      const url = pageHref(safeURL(item.url,'link'));
      const attrs = item.newTab ? ` target="_blank" rel="noopener noreferrer" aria-label="${escape(item.label)} (opens in a new tab)"` : '';
      return `<a href="${escape(url)}"${attrs}>${escape(item.label)}${item.newTab ? '<span aria-hidden="true">↗</span>' : ''}</a>`;
    }).join('');
  }

  function cards(entries, kind) {
    return entries.map((entry,index) => `<article class="project-card theme-${escape(entry.cover)}"><button class="project-button" data-${kind}="${escape(entry.id)}" aria-label="Read about ${escape(entry.title)}"><div class="project-info"><span class="project-category">${escape(entry.category)}</span><h3>${escape(entry.title)}</h3><p class="project-summary">${escape(entry.description)}</p><span class="project-more">${kind === 'research' ? 'Explore research' : 'Explore project'} <span aria-hidden="true">›</span></span></div>${art(entry,index)}</button></article>`).join('');
  }

  function render() {
    const {profile:p,projects,updates,resources} = current;
    text('brand-name',p.name); text('footer-name',p.name); text('year',new Date().getFullYear());
    renderNavigation();
    if (document.body.dataset.page === 'research') {
      document.title = 'Research — ' + p.name;
      document.querySelector('meta[name="description"]').content = 'Research, ideas, and work in progress from ' + p.name + '.';
      text('research-affiliation',p.role);
      const research = current.research || [];
      $('research-items').innerHTML = cards(research,'research');
      $('research-empty').hidden = research.length > 0;
      document.dispatchEvent(new Event('portfolio-rendered'));
      return;
    }
    document.title = p.name + ' — Work & ideas';
    document.querySelector('meta[name="description"]').content = p.role + '. ' + p.bio.slice(0,145);
    text('brand-name',p.name); text('footer-name',p.name); text('hero-intro',`Hi, I’m ${p.name}.`);
    const lines = p.headline.split('\n');
    $('hero-title').replaceChildren();
    lines.forEach((line, index) => { if (index) $('hero-title').append(document.createElement('br')); const element = document.createElement(index ? 'em' : 'span'); element.textContent = line; $('hero-title').append(element); });
    text('hero-role',p.role); text('about-role',p.role); text('availability',p.availability); text('location',p.location); text('year',new Date().getFullYear());
    $('bio').innerHTML = p.bio.split(/\n\s*\n/).map((paragraph) => `<p>${escape(paragraph)}</p>`).join('');
    const photo = safeURL(p.photo,'image');
    $('portrait').innerHTML = photo ? `<img src="${escape(photo)}" alt="">` : escape(p.initials || p.name.split(/\s+/).map((s) => s[0]).slice(0,2).join(''));
    const heroImage = safeURL(p.heroImage || '','image');
    $('hero-custom-image').hidden = !heroImage;
    if (heroImage) $('hero-custom-image').src = heroImage;
    $('hero-sculpture').style.display = heroImage ? 'none' : '';
    const github = safeURL(p.github,'link'); $('github-link').hidden = !github; if (github) $('github-link').href = github;
    text('project-count',String(projects.length).padStart(2,'0'));
    $('projects').innerHTML = projects.length ? cards(projects,'project') : '<p class="empty-state">New projects are on the way.</p>';
    const sorted = [...updates].sort((a,b) => b.date.localeCompare(a.date));
    $('updates').innerHTML = sorted.length ? sorted.map((update) => `<button class="note-row" data-update="${escape(update.id)}" aria-label="Read ${escape(update.title)}"><time datetime="${escape(update.date)}">${dateFormat(update.date)}</time><h3>${escape(update.title)}</h3><span class="note-summary">${escape(update.body.replace(/\s+/g,' ').slice(0,180))}${update.body.replace(/\s+/g,' ').length > 180 ? '…' : ''}</span><span class="note-arrow" aria-hidden="true">+</span></button>`).join('') : '<p class="empty-state">A few thoughts are taking shape. Check back soon.</p>';
    $('resources-section').hidden = !resources.length;
    $('resources').innerHTML = resources.map((resource) => {
      const url = safeURL(resource.url,'file'); const isPdf = url.startsWith('data:application/pdf;');
      return `<a class="resource-card" href="${escape(url)}" ${isPdf ? `download="${escape(resource.title.replace(/[^a-z0-9_-]/gi,'_'))}.pdf"` : 'target="_blank" rel="noopener noreferrer"'}><span aria-hidden="true">↗</span><h3>${escape(resource.title)}</h3><p>${escape(resource.description)}</p><small>${isPdf ? 'Download PDF ↓' : 'Open resource ↗'}</small></a>`;
    }).join('');
    $('contact-link').hidden = !p.email; $('contact-unset').hidden = Boolean(p.email);
    if (p.email) $('contact-link').href = 'mailto:' + p.email;
    document.dispatchEvent(new Event('portfolio-rendered'));
  }

  function showDetail(entry, type) {
    text('detail-meta',type === 'project' ? entry.category.toUpperCase() : dateFormat(entry.date));
    text('detail-title',entry.title); text('detail-body',type === 'project' ? entry.description : entry.body);
    const link = type === 'project' ? safeURL(entry.url,'link') : '';
    $('detail-link').hidden = !link; if (link) $('detail-link').href = pageHref(link);
    $('detail-dialog').showModal();
  }
  document.addEventListener('click',(event) => {
    if (!current) return;
    const project = event.target.closest('[data-project]'); const update = event.target.closest('[data-update]');
    const research = event.target.closest('[data-research]');
    if (project) { const entry = current.projects.find((p) => p.id === project.dataset.project); if (entry) showDetail(entry,'project'); }
    if (update) { const entry = current.updates.find((p) => p.id === update.dataset.update); if (entry) showDetail(entry,'update'); }
    if (research) { const entry = (current.research || []).find((p) => p.id === research.dataset.research); if (entry) showDetail(entry,'project'); }
  });
  $('detail-dialog').querySelector('.detail-close').addEventListener('click',() => $('detail-dialog').close());
  $('detail-dialog').addEventListener('click',(event) => { if (event.target === $('detail-dialog')) { const rect = $('detail-dialog').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) $('detail-dialog').close(); } });

  function revealSections() {
    if (!('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:0, rootMargin:'0px 0px -20px 0px'});
    document.querySelectorAll('[data-reveal]').forEach((section) => {
      section.classList.add('reveal-ready');
      observer.observe(section);
    });
  }

  function initHeroZoom() {
    const track = $('hero-art-track');
    const stage = $('hero-art-stage');
    const visual = $('hero-zoom-visual');
    if (!track || !stage || !visual || !window.requestAnimationFrame || !window.addEventListener || !window.getComputedStyle || !window.matchMedia) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pending = false;
    let stickyTop = 64;
    const update = () => {
      pending = false;
      if (motion.matches) {
        visual.style.setProperty('--hero-zoom', '1');
        return;
      }
      const distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const progress = Math.max(0, Math.min(1, (stickyTop - track.getBoundingClientRect().top) / distance));
      const eased = progress * progress * (3 - 2 * progress);
      const maximum = window.innerWidth <= 700 ? 1.5 : 1.75;
      visual.style.setProperty('--hero-zoom', (1 + eased * (maximum - 1)).toFixed(4));
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(update);
    };
    const measure = () => {
      track.classList.toggle('hero-zoom-enabled', !motion.matches);
      stickyTop = motion.matches ? 0 : parseFloat(window.getComputedStyle(stage).top) || 64;
      schedule();
    };
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', measure, {passive:true});
    window.addEventListener('pageshow', measure);
    document.addEventListener('portfolio-rendered', measure);
    if (motion.addEventListener) motion.addEventListener('change', measure);
    else if (motion.addListener) motion.addListener(measure);
    measure();
  }

  async function start() {
    try {
      let data;
      if (window.PORTFOLIO_PREVIEW_CONTENT) data = structuredClone(window.PORTFOLIO_PREVIEW_CONTENT);
      else { const response = await fetch('content.json',{cache:'no-store'}); if (!response.ok) throw new Error(`The content file could not be loaded (${response.status}).`); data = await response.json(); }
      validateContent(data); current = structuredClone(data);
      window.Portfolio = { getContent:() => structuredClone(current), publishedContent:structuredClone(data), safeURL, validateContent, setContent:(next) => { validateContent(next); current = structuredClone(next); render(); } };
      render(); revealSections(); initHeroZoom(); document.dispatchEvent(new Event('portfolio-ready'));
    } catch (error) {
      const notice = document.createElement('p'); notice.className='load-error'; notice.textContent = 'The portfolio content could not be loaded. Open the site through a local web server or GitHub Pages, and check content.json. ' + error.message; $('main').prepend(notice);
      document.querySelectorAll('[data-edit-site]').forEach((button) => {button.disabled=true;button.title='Load valid content.json to use the editor.';});
    }
  }
  start();
})();
