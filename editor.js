/* Your portfolio's local editor. Publishing happens only after a GitHub commit. */
(() => {
  'use strict';
  const STORAGE_KEY = `portfolio-draft:v1:${location.pathname.replace(/(?:index|research)\.html$/, '')}`;
  let draft;
  let tab = 'profile';
  let dialog;
  let panel;
  let status;
  let banner;
  let lastTrigger;
  let dirty = false;
  const boundInputs = new WeakMap();
  const clone = value => JSON.parse(JSON.stringify(value));
  const DEFAULT_NAVIGATION = [
    {id: 'nav-home', label: 'Home', url: 'index.html', newTab: false},
    {id: 'nav-research', label: 'Research', url: 'research.html', newTab: false},
    {id: 'nav-about', label: 'About', url: 'index.html#about', newTab: false},
    {id: 'nav-contact', label: 'Contact', url: 'index.html#contact', newTab: false}
  ];
  const normalizeDraft = data => {
    if (data.navigation === undefined) data.navigation = clone(DEFAULT_NAVIGATION);
    if (data.research === undefined) data.research = [];
    if (data.profile && typeof data.profile === 'object' && data.profile.heroImage === undefined) data.profile.heroImage = '';
    return data;
  };
  const api = () => {
    if (!window.Portfolio) throw new Error('The portfolio is still loading. Please try again.');
    return window.Portfolio;
  };

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    children.forEach(child => node.append(child));
    return node;
  }
  const button = (label, onClick, className = 'pe-button') => el('button', {
    type: 'button', class: className, text: label, onclick: onClick
  });
  function say(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('pe-status-error', isError);
  }
  function changed() {
    dirty = true;
    say('Unsaved changes · save a draft, preview, or download when ready.');
  }
  function saveDraft(showMessage = true) {
    try {
      api().validateContent(draft);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
      dirty = false;
      if (showMessage) say('Draft saved in this browser. Your live website has not changed.');
      return true;
    } catch (error) {
      say(error.name === 'QuotaExceededError'
        ? 'This draft is too large for browser storage. Download content.json to keep your changes.'
        : error.message, true);
      return false;
    }
  }
  function removeDraft() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* Storage may be disabled. */ }
  }
  function downloadContent(data = draft) {
    try {
      api().validateContent(data);
      const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const link = el('a', {href: url, download: 'content.json'});
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (dialog.open) say('Downloaded. Upload content.json to your GitHub repository and commit to publish.');
    } catch (error) { say(error.message, true); }
  }
  function preview() {
    try {
      api().validateContent(draft);
      api().setContent(clone(draft));
      const saved = saveDraft(false);
      showBanner(saved);
      dialog.close();
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (error) { say(error.message, true); }
  }
  function showBanner(saved) {
    if (banner) banner.remove();
    banner = el('aside', {class: 'pe-preview-bar', 'aria-label': 'Local preview controls'}, [
      el('span', {class: 'pe-preview-dot', 'aria-hidden': 'true'}),
      el('div', {class: 'pe-preview-copy'}, [
        el('strong', {text: 'Local preview'}),
        el('span', {text: saved ? 'Only you see these changes.' : 'Download to keep these changes.'})
      ]),
      button('Edit', () => openEditor(), 'pe-button pe-button-small'),
      button('Download', () => downloadContent(api().getContent()), 'pe-button pe-button-primary pe-button-small'),
      button('Exit preview', () => {
        api().setContent(clone(api().publishedContent));
        banner.remove(); banner = undefined;
      }, 'pe-button pe-button-quiet pe-button-small')
    ]);
    document.body.append(banner);
  }

  let fieldNumber = 0;
  function field(label, object, key, options = {}) {
    const id = `pe-field-${++fieldNumber}`;
    const input = el(options.multiline ? 'textarea' : 'input', {
      id, class: 'pe-input', ...(options.multiline ? {rows: options.rows || '3'} : {type: options.type || 'text'}),
      ...(options.placeholder ? {placeholder: options.placeholder} : {}),
      ...(options.maxLength ? {maxlength: options.maxLength} : {})
    });
    input.value = object[key] || '';
    if (!boundInputs.has(object)) boundInputs.set(object, new Map());
    boundInputs.get(object).set(key, input);
    input.addEventListener('input', () => { object[key] = input.value; changed(); });
    const group = el('div', {class: `pe-field${options.wide ? ' pe-wide' : ''}`}, [
      el('label', {for: id, text: label}), input
    ]);
    if (options.hint) {
      const hint = el('span', {id: `${id}-hint`, class: 'pe-hint', text: options.hint});
      input.setAttribute('aria-describedby', hint.id);
      group.append(hint);
    }
    return group;
  }
  function selectField(label, object, key, choices) {
    const id = `pe-field-${++fieldNumber}`;
    const select = el('select', {id, class: 'pe-input'});
    choices.forEach(([value, text]) => select.append(el('option', {value, text})));
    select.value = object[key] || choices[0][0];
    select.addEventListener('change', () => { object[key] = select.value; changed(); });
    return el('div', {class: 'pe-field'}, [el('label', {for: id, text: label}), select]);
  }
  function checkboxField(label, object, key) {
    const id = `pe-field-${++fieldNumber}`;
    const input = el('input', {id, type: 'checkbox', class: 'pe-checkbox'});
    input.checked = Boolean(object[key]);
    input.addEventListener('change', () => { object[key] = input.checked; changed(); });
    return el('div', {class: 'pe-field pe-wide pe-check-field'}, [
      el('label', {for: id, class: 'pe-check-label'}, [input, el('span', {text: label})])
    ]);
  }
  function upload(label, object, key, kind) {
    const id = `pe-field-${++fieldNumber}`;
    const isImage = kind === 'image';
    const fileInput = el('input', {id, type: 'file', class: 'pe-file-input',
      accept: isImage ? 'image/jpeg,image/png,image/webp,image/gif' : 'application/pdf,.pdf'});
    const detail = el('span', {class: 'pe-hint', text: isImage
      ? 'JPG, PNG, WebP, or GIF · up to 3 MB. Stored inside content.json.'
      : 'PDF · up to 5 MB. Stored inside content.json.'});
    const indicator = el('span', {class: 'pe-file-indicator', text: object[key] ? 'A file or URL is already set.' : 'No file selected.'});
    const clear = button('Clear', () => {
      object[key] = ''; fileInput.value = ''; indicator.textContent = 'File cleared.'; changed();
      const urlInput = boundInputs.get(object)?.get(key);
      if (urlInput) urlInput.value = '';
    }, 'pe-button pe-button-quiet pe-button-small');
    const group = el('div', {class: 'pe-field pe-wide pe-upload'}, [
      el('label', {for: id, text: label}), fileInput, detail,
      el('div', {class: 'pe-file-row'}, [indicator, clear])
    ]);
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      const limit = (isImage ? 3 : 5) * 1024 * 1024;
      if (file.size > limit) { say(`Choose a ${isImage ? 'photo smaller than 3 MB' : 'PDF smaller than 5 MB'}.`, true); fileInput.value = ''; return; }
      if (isImage && !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
        say('Choose a JPG, PNG, WebP, or GIF image.', true); fileInput.value = ''; return;
      }
      if (!isImage && file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        say('Choose a PDF document.', true); fileInput.value = ''; return;
      }
      try {
        const url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('This file could not be read. Please choose it again.'));
          reader.readAsDataURL(file);
        });
        object[key] = !isImage ? url.replace(/^data:[^;]*;/, 'data:application/pdf;') : url;
        indicator.textContent = `${file.name} added (${Math.round(file.size / 1024)} KB).`;
        const urlInput = boundInputs.get(object)?.get(key);
        if (urlInput) urlInput.value = object[key];
        changed();
      } catch (error) { say(error.message, true); }
    });
    return group;
  }

  function sectionHeading(title, description, action) {
    const heading = el('div', {class: 'pe-section-heading'}, [
      el('div', {}, [el('h2', {text: title}), el('p', {text: description})])
    ]);
    if (action) heading.append(action);
    return heading;
  }
  function profilePanel() {
    const p = draft.profile;
    panel.append(sectionHeading('Make yourself at home.', 'Start with the essentials. You can change everything later.'));
    panel.append(el('div', {class: 'pe-fields'}, [
      field('Your name', p, 'name', {placeholder: 'Your Name', maxLength: '120'}),
      field('Monogram / initials', p, 'initials', {placeholder: 'YN', maxLength: '5'}),
      field('What you do', p, 'role', {placeholder: 'Designer, developer, creative thinker', wide: true}),
      field('Headline', p, 'headline', {multiline: true, wide: true, placeholder: 'A few words about what drives you.'}),
      field('About you', p, 'bio', {multiline: true, rows: '5', wide: true}),
      field('Location', p, 'location', {placeholder: 'City, country'}),
      field('Availability', p, 'availability', {placeholder: 'Open to new opportunities'}),
      field('Email', p, 'email', {type: 'email', placeholder: 'hello@example.com'}),
      field('GitHub profile URL', p, 'github', {type: 'url', placeholder: 'https://github.com/your-username'}),
      field('Photo URL (optional)', p, 'photo', {wide: true, hint: 'Use an image URL, or upload a photo below.'}),
      upload('Upload a profile photo', p, 'photo', 'image'),
      field('Main image URL (optional)', p, 'heroImage', {wide: true, hint: 'Choose the main image shown at the top of your website. Use an image URL or upload one below.'}),
      upload('Upload the main image', p, 'heroImage', 'image')
    ]));
  }
  function entryCard(title, description, remove, children) {
    return el('section', {class: 'pe-entry'}, [
      el('div', {class: 'pe-entry-head'}, [
        el('div', {}, [el('h3', {text: title}), ...(description ? [el('span', {class: 'pe-hint', text: description})] : [])]),
        button('Remove', remove, 'pe-button pe-button-danger pe-button-small')
      ]),
      el('div', {class: 'pe-fields'}, children)
    ]);
  }
  const newId = () => window.crypto?.randomUUID?.() || `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  function addEntry(collection, value) {
    const limit = collection === 'navigation' ? 8 : 100;
    if (draft[collection].length >= limit) { say(collection === 'navigation' ? 'You can add up to 8 menu headings.' : 'You can add up to 100 entries in each section.', true); return; }
    draft[collection].push({id: newId(), ...value});
    changed(); renderPanel();
    const entries = panel.querySelectorAll('.pe-entry');
    const last = entries[entries.length - 1];
    last?.scrollIntoView({behavior: 'smooth', block: 'center'});
    last?.querySelector('input')?.focus({preventScroll: true});
  }
  function removeEntry(collection, index) {
    if (!confirm('Remove this entry from your draft? This will not change the live website.')) return;
    draft[collection].splice(index, 1); changed(); renderPanel();
  }
  function projectCollectionPanel(collection, isResearch = false) {
    const noun = isResearch ? 'Research' : 'Project';
    panel.append(sectionHeading(isResearch ? 'Share what you are discovering.' : 'Work worth sharing.',
      isResearch ? 'Add research, publications, or ongoing investigations to your Research page.' : 'Add projects, case studies, or anything you have made.',
      button(isResearch ? '+ Add research' : '+ Add project', () => addEntry(collection, {title: isResearch ? 'New research' : 'New project', category: isResearch ? 'Research area' : 'Personal project', description: '', url: '', cover: 'orbit', image: ''}), 'pe-button pe-button-primary')));
    draft[collection].forEach((p, i) => panel.append(entryCard(`${noun} ${String(i + 1).padStart(2, '0')}`, '', () => removeEntry(collection, i), [
      field(isResearch ? 'Research title' : 'Project title', p, 'title'), field(isResearch ? 'Research area' : 'Category', p, 'category', {placeholder: isResearch ? 'Research field or topic' : 'Design, development, research…'}),
      field(isResearch ? 'Summary' : 'Description', p, 'description', {multiline: true, wide: true}),
      field(isResearch ? 'External project or publication URL (optional)' : 'Project link (optional)', p, 'url', {type: 'url', wide: true, placeholder: 'https://…'}),
      selectField('Cover artwork', p, 'cover', [['orbit', 'Orbit — midnight & violet'], ['grid', 'Grid — sky blue'], ['terrain', 'Terrain — warm neutral']]),
      field('Cover image URL (optional)', p, 'image', {hint: 'An uploaded image replaces the artwork.'}),
      upload(isResearch ? 'Upload a research cover' : 'Upload a project cover', p, 'image', 'image')
    ])));
    if (!draft[collection].length) empty(isResearch ? 'Your research belongs here. Add an entry to your Research page.' : 'Your next project belongs here. Add one above.');
  }
  function projectsPanel() { projectCollectionPanel('projects'); }
  function researchPanel() { projectCollectionPanel('research', true); }
  function updatesPanel() {
    panel.append(sectionHeading('Keep the story going.', 'Share a short update, an idea, or something you learned.',
      button('+ Add update', () => {
        const today = new Date();
        const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        addEntry('updates', {title: 'A new update', date, body: ''});
      }, 'pe-button pe-button-primary')));
    draft.updates.forEach((p, i) => panel.append(entryCard(`Update ${String(i + 1).padStart(2, '0')}`, '', () => removeEntry('updates', i), [
      field('Title', p, 'title'), field('Date', p, 'date', {type: 'date'}),
      field('Your update', p, 'body', {multiline: true, wide: true, rows: '7', hint: 'Plain text. Paragraphs are preserved.'})
    ])));
    if (!draft.updates.length) empty('A small thought can be the start of a great conversation.');
  }
  function resourcesPanel() {
    panel.append(sectionHeading('A place for the details.', 'Share a résumé, a document, or a useful link.',
      button('+ Add file or link', () => addEntry('resources', {title: 'New resource', description: '', url: ''}), 'pe-button pe-button-primary')));
    draft.resources.forEach((p, i) => panel.append(entryCard(`Resource ${String(i + 1).padStart(2, '0')}`, '', () => removeEntry('resources', i), [
      field('Title', p, 'title', {placeholder: 'My résumé'}), field('Short description', p, 'description', {placeholder: 'PDF · updated this month'}),
      field('File path or URL', p, 'url', {wide: true, hint: 'Use a URL, uploads/your-file.pdf, or upload a PDF below.'}),
      upload('Upload a PDF', p, 'url', 'pdf')
    ])));
    if (!draft.resources.length) empty('Add a résumé, document, or link whenever you are ready.');
  }
  function navigationPanel() {
    panel.append(sectionHeading('Make every heading go somewhere.', 'Link your menu to another page or an external website. Menu headings appear in the order shown below.',
      button('+ Add menu heading', () => addEntry('navigation', {label: 'New page', url: 'research.html', newTab: false}), 'pe-button pe-button-primary')));
    draft.navigation.forEach((item, index) => panel.append(entryCard(`Menu heading ${String(index + 1).padStart(2, '0')}`, '', () => removeEntry('navigation', index), [
      field('Heading label', item, 'label', {placeholder: 'Research', maxLength: '60', wide: true}),
      field('Page or website URL', item, 'url', {placeholder: 'research.html or https://example.com', wide: true, hint: 'Use research.html for a page in this website, index.html#about for a section, or https://… for an external website. Separate pages must exist in your repository.'}),
      checkboxField('Open in a new tab', item, 'newTab')
    ])));
    if (!draft.navigation.length) empty('Add a menu heading to help visitors explore your website.');
  }
  function empty(text) { panel.append(el('p', {class: 'pe-empty', text})); }
  function renderPanel() {
    panel.replaceChildren();
    fieldNumber = 0;
    dialog.querySelectorAll('[role="tab"]').forEach(node => {
      const selected = node.dataset.tab === tab;
      node.setAttribute('aria-selected', String(selected));
      node.tabIndex = selected ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `pe-tab-${tab}`);
    ({profile: profilePanel, navigation: navigationPanel, research: researchPanel, projects: projectsPanel, updates: updatesPanel, resources: resourcesPanel})[tab]();
    panel.scrollTop = 0;
  }
  async function importContent(file) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) { say('Choose a content.json file smaller than 15 MB.', true); return; }
    try {
      const imported = normalizeDraft(JSON.parse(await file.text()));
      api().validateContent(imported);
      draft = clone(imported);
      changed(); renderPanel();
      say('Content imported into your draft. Preview it or download to keep your changes.');
    } catch (error) { say(`Could not import this file: ${error.message}`, true); }
  }
  function resetPublished() {
    if (!confirm('Replace this local draft with the published content? Your live website will not change.')) return;
    draft = normalizeDraft(clone(api().publishedContent));
    api().setContent(clone(draft));
    removeDraft(); dirty = false;
    if (banner) { banner.remove(); banner = undefined; }
    renderPanel(); say('Published content restored. Local draft cleared.');
  }
  function buildDialog() {
    dialog = el('dialog', {class: 'pe-dialog', 'aria-labelledby': 'pe-title'});
    const header = el('header', {class: 'pe-header'}, [
      el('div', {}, [el('p', {class: 'pe-eyebrow', text: 'YOUR SPACE, YOUR STORY'}), el('h1', {id: 'pe-title', text: 'Edit your portfolio'})]),
      button('×', () => dialog.close(), 'pe-close')
    ]);
    header.querySelector('button').setAttribute('aria-label', 'Close editor');
    const tabs = el('div', {class: 'pe-tabs', role: 'tablist', 'aria-label': 'Portfolio sections'});
    [['profile', '01', 'Profile'], ['navigation', '02', 'Navigation'], ['research', '03', 'Research'], ['projects', '04', 'Projects'], ['updates', '05', 'Updates'], ['resources', '06', 'Files & links']].forEach(([key, number, title]) => {
      const item = el('button', {type: 'button', role: 'tab', id: `pe-tab-${key}`, 'data-tab': key,
        'aria-controls': 'pe-panel', 'aria-selected': key === tab ? 'true' : 'false', tabindex: key === tab ? '0' : '-1',
        onclick: () => { tab = key; renderPanel(); }}, [el('span', {class: 'pe-tab-number', text: number}), el('span', {text: title})]);
      tabs.append(item);
    });
    tabs.addEventListener('keydown', event => {
      const choices = [...tabs.querySelectorAll('[role="tab"]')];
      let index = choices.indexOf(document.activeElement);
      if (index < 0) return;
      if (['ArrowRight', 'ArrowDown'].includes(event.key)) index = (index + 1) % choices.length;
      else if (['ArrowLeft', 'ArrowUp'].includes(event.key)) index = (index + choices.length - 1) % choices.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = choices.length - 1;
      else return;
      event.preventDefault(); choices[index].click(); choices[index].focus();
    });
    const importInput = el('input', {type: 'file', accept: 'application/json,.json', hidden: '', 'aria-label': 'Import content.json'});
    importInput.addEventListener('change', () => { importContent(importInput.files[0]); importInput.value = ''; });
    const sidebar = el('aside', {class: 'pe-sidebar'}, [tabs,
      el('div', {class: 'pe-publish-note'}, [el('strong', {text: 'How to publish'}),
        el('ol', {}, [el('li', {text: 'Preview your changes.'}), el('li', {text: 'Download content.json.'}), el('li', {text: 'Upload it to your GitHub repository and commit.'})]),
        el('p', {text: 'This editor changes your browser only. Anyone can try it; only repository access lets you publish.'})]),
      el('div', {class: 'pe-tools'}, [button('Import content.json', () => importInput.click(), 'pe-button pe-button-quiet'),
        button('Restore published content', resetPublished, 'pe-button pe-button-quiet'), importInput])
    ]);
    panel = el('div', {id: 'pe-panel', class: 'pe-panel', role: 'tabpanel', tabindex: '0'});
    status = el('p', {class: 'pe-status', role: 'status', 'aria-live': 'polite'});
    const footer = el('footer', {class: 'pe-footer'}, [status,
      el('div', {class: 'pe-actions'}, [button('Save draft', () => saveDraft()),
        button('Preview changes ↗', preview), button('Download content.json', () => { saveDraft(false); downloadContent(); }, 'pe-button pe-button-primary')])
    ]);
    dialog.append(header, el('div', {class: 'pe-body'}, [sidebar, panel]), footer);
    dialog.addEventListener('close', () => { document.documentElement.classList.remove('pe-editor-open'); lastTrigger?.focus({preventScroll: true}); });
    document.body.append(dialog);
  }
  function openEditor(trigger) {
    if (!dialog) buildDialog();
    if (dialog.open) return;
    lastTrigger = trigger || document.activeElement;
    if (trigger?.dataset.editTab && ['profile','navigation','research','projects','updates','resources'].includes(trigger.dataset.editTab)) tab = trigger.dataset.editTab;
    let restored = false;
    let unavailable = false;
    if (!draft) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) { const parsed = normalizeDraft(JSON.parse(saved)); api().validateContent(parsed); draft = clone(parsed); restored = true; }
      } catch (_) { unavailable = true; }
    }
    if (!draft) draft = api().getContent();
    normalizeDraft(draft);
    renderPanel();
    say(unavailable ? 'Browser storage is unavailable or an old draft could not be loaded. Download content.json to keep your work.'
      : restored ? 'Your saved local draft is ready. The live website has not changed.'
      : dirty ? 'Your changes are here. Save, preview, or download when ready.'
      : 'Changes stay in this browser until you upload content.json to GitHub.');
    dialog.showModal();
    document.documentElement.classList.add('pe-editor-open');
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-edit-site]');
    if (!trigger) return;
    event.preventDefault();
    try { openEditor(trigger); } catch (error) { window.alert(error.message); }
  });
  const attachEditor = () => { if (window.Portfolio) window.Portfolio.openEditor = openEditor; };
  document.addEventListener('portfolio-ready', attachEditor);
  attachEditor();
})();
