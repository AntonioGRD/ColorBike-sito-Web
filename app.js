/**
 * COLORBIKE — CARROZZERIA GATTO
 * High-Performance Vanilla JS Architecture (v2.1)
 */

'use strict';

// =============================================================================
// 1. CONFIGURATION & STATE
// =============================================================================
const CONFIG = {
  storageKey: 'colorbike_store_v12',
  pinStorageKey: 'colorbike_admin_pin',
  defaultPin: '0000',
  whatsappNumber: '393384544717'
};

const STATE = {
  data: null,
  isAdminUnlocked: false,
  activeFilter: 'tutti',
  portfolioExpanded: false,
  activeAdminTab: 'tab-services',
  beforeImgData: null,
  afterImgData: null
};

// =============================================================================
// 2. DATA INITIALIZATION & LOCALSTORAGE SYNC
// =============================================================================
async function initAppData() {
  // Fetch data.json on each load to guarantee updated portfolio and categories
  try {
    const res = await fetch('data.json?v=' + Date.now());
    if (res.ok) {
      STATE.data = await res.json();
      saveStateToStorage();
    }
  } catch (err) {
    console.warn('Fetch data.json fallita, fallback su cache locale', err);
    const cached = localStorage.getItem(CONFIG.storageKey);
    if (cached) {
      try {
        STATE.data = JSON.parse(cached);
      } catch (e) {}
    }
  }

  if (
    !STATE.data ||
    !Array.isArray(STATE.data.services) || STATE.data.services.length === 0 ||
    !Array.isArray(STATE.data.portfolio) || STATE.data.portfolio.length === 0 ||
    !Array.isArray(STATE.data.subcategories) || STATE.data.subcategories.length === 0
  ) {
    STATE.data = getFallbackData();
    saveStateToStorage();
  }

  renderServices();
  renderPortfolioSubnav();
  renderPortfolio(STATE.activeFilter);
}

function saveStateToStorage() {
  if (!STATE.data) return;
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(STATE.data));
  } catch (e) {
    console.warn('LocalStorage pieno o disabilitato', e);
  }
}

function getStoredPin() {
  return localStorage.getItem(CONFIG.pinStorageKey) || (STATE.data && STATE.data.adminPin) || CONFIG.defaultPin;
}

// =============================================================================
// 3. ICONS HELPER (VETTORIALI SVG AD ALTA DEFINIZIONE)
// =============================================================================
function getServiceSvgIcon(type) {
  switch (type) {
    case 'spray':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M4 14v4a2 2 0 0 0 2 2h8V10H6a2 2 0 0 0-2 2z"/><path d="M7 10V7a3 3 0 0 1 6 0v3"/><path d="M12 4V2"/><path d="M9 2h6"/><circle cx="7" cy="14" r="1"/></svg>`;
    case 'shield':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`;
    case 'flag':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`;
    case 'brush':
    case 'airbrush':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 8c.5-3 1-5 4-7"/><path d="M14.5 17.5 4.5 7.5"/></svg>`;
    case 'tuning':
    case 'sparkles':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/></svg>`;
    case 'helmet':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a9 9 0 0 0-9 9v3a3 3 0 0 0 3 3h1v-4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4h1a3 3 0 0 0 3-3v-3a9 9 0 0 0-9-9z"/><path d="M7 12h10v5H7z"/><circle cx="12" cy="14.5" r="1"/></svg>`;
    case 'wrench':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;
    case 'bolt':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    default:
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
  }
}

// =============================================================================
// 4. RENDERING DEI SERVIZI (SPECIALIZZAZIONI UFFICIALI)
// =============================================================================
function renderServices() {
  const container = document.getElementById('services-grid');
  if (!container || !STATE.data || !STATE.data.services) return;

  container.innerHTML = '';

  // Filtra per mostrare esclusivamente i servizi attivi (nessuno slot vuoto)
  const activeServices = STATE.data.services.filter(s => s.status === 'active');

  activeServices.forEach((service, index) => {
    const slotNumber = String(index + 1).padStart(2, '0');
    const card = document.createElement('div');
    card.className = 'service-card';
    card.innerHTML = `
      <div class="card-header-telemetry">
        <div class="card-icon-wrap">
          ${getServiceSvgIcon(service.icon)}
        </div>
        <span class="card-status-badge">[ SPECIALIZZAZIONE ${slotNumber} ]</span>
      </div>
      <h3 class="card-title">${escapeHtml(service.title)}</h3>
      ${service.subtitle ? `<div class="card-subtitle">${escapeHtml(service.subtitle)}</div>` : ''}
      <p class="card-desc">${escapeHtml(service.description)}</p>
      <div class="card-tags">
        ${(service.tags || []).map(tag => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join('')}
      </div>
    `;
    container.appendChild(card);
  });
}

// =============================================================================
// 5. RENDERING DEL PORTFOLIO "I NOSTRI LAVORI" CON SOTTOCATEGORIE E PAGINAZIONE
// =============================================================================
const SLIDER_STATES = new WeakMap();
let sliderResizeObserver = null;
let subnavResizeObserver = null;
let cookieBannerResizeObserver = null;
let headerResizeObserver = null;

function ensureSliderResizeObserver() {
  if (sliderResizeObserver || typeof ResizeObserver === 'undefined') return sliderResizeObserver;
  sliderResizeObserver = new ResizeObserver((entries) => {
    entries.forEach(entry => {
      const api = SLIDER_STATES.get(entry.target);
      if (api) api.sync();
    });
  });
  return sliderResizeObserver;
}

function syncAllSliders() {
  document.querySelectorAll('.slider-stage').forEach(stage => {
    const api = SLIDER_STATES.get(stage);
    if (api) api.sync();
  });
}

function updateSubnavFade() {
  const subnav = document.getElementById('portfolio-subnav');
  const fadeRight = document.querySelector('.subnav-fade-right');
  const hint = document.querySelector('.subnav-scroll-hint');
  if (!subnav || !fadeRight) return;

  const canScroll = subnav.scrollWidth - subnav.clientWidth > 2;
  const atEnd = subnav.scrollLeft + subnav.clientWidth >= subnav.scrollWidth - 2;

  fadeRight.classList.toggle('is-hidden', !canScroll || atEnd);
  if (hint) {
    hint.classList.toggle('hidden', !canScroll);
  }
}

function setupPortfolioSubnavSync() {
  const subnav = document.getElementById('portfolio-subnav');
  if (!subnav) return;

  if (!subnav.dataset.syncBound) {
    subnav.dataset.syncBound = 'true';
    subnav.addEventListener('scroll', updateSubnavFade, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      if (subnavResizeObserver) subnavResizeObserver.disconnect();
      subnavResizeObserver = new ResizeObserver(() => updateSubnavFade());
      subnavResizeObserver.observe(subnav);
    }
  }
  requestAnimationFrame(updateSubnavFade);
}

function renderPortfolioSubnav() {
  const navContainer = document.getElementById('portfolio-subnav');
  if (!navContainer || !STATE.data || !STATE.data.portfolio) return;

  const subcats = STATE.data.subcategories || [
    { id: 'tutti', label: 'Tutti i Lavori' },
    { id: 'moto-stradali', label: 'Moto Stradali' },
    { id: 'scooter', label: 'Scooter & Maxiscooter' },
    { id: 'custom-harley', label: 'Custom & Harley' },
    { id: 'aerografo-cubicatura', label: 'Aerografo & Cubicatura' },
    { id: 'serbatoi', label: 'Serbatoi' }
  ];

  navContainer.innerHTML = '';

  subcats.forEach(sub => {
    const count = sub.id === 'tutti'
      ? STATE.data.portfolio.length
      : STATE.data.portfolio.filter(p => p.category === sub.id).length;

    if (count === 0 && sub.id !== 'tutti') return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `subnav-pill ${STATE.activeFilter === sub.id ? 'active' : ''}`;
    btn.setAttribute('data-subcat', sub.id);
    btn.innerHTML = `
      <span>${escapeHtml(sub.label)}</span>
      <span class="subnav-count">${count}</span>
    `;

    btn.addEventListener('click', () => {
      document.querySelectorAll('.subnav-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.activeFilter = sub.id;
      // Per una categoria specifica mostra tutti gli elementi; per 'tutti' parte compatto
      STATE.portfolioExpanded = (sub.id !== 'tutti');
      renderPortfolio(sub.id);
    });

    navContainer.appendChild(btn);
  });

  setupPortfolioSubnavSync();
}

function renderPortfolio(filterCategory = 'tutti') {
  const container = document.getElementById('portfolio-grid');
  const expandBox = document.getElementById('portfolio-expand-box');
  const loadMoreBtn = document.getElementById('btn-portfolio-load-more');
  if (!container || !STATE.data || !STATE.data.portfolio) return;

  STATE.activeFilter = filterCategory;
  if (sliderResizeObserver) {
    container.querySelectorAll('.slider-stage').forEach(stage => sliderResizeObserver.unobserve(stage));
  }
  container.innerHTML = '';

  const allFiltered = STATE.data.portfolio.filter(item => {
    if (filterCategory === 'tutti') return true;
    return item.category === filterCategory;
  });

  if (allFiltered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px; color: var(--text-dark);">
        <p style="font-size: 1.2rem; font-family: var(--font-tech); text-transform: uppercase;">Nessun lavoro presente in questa categoria.</p>
      </div>
    `;
    if (expandBox) expandBox.classList.add('hidden');
    return;
  }

  // Paginazione fluida su "Tutti": mostra 6 card iniziali per non appesantire la pagina
  const PAGE_LIMIT = 6;
  let itemsToRender = allFiltered;
  const isCapped = (filterCategory === 'tutti' && !STATE.portfolioExpanded && allFiltered.length > PAGE_LIMIT);

  if (isCapped) {
    itemsToRender = allFiltered.slice(0, PAGE_LIMIT);
    if (expandBox && loadMoreBtn) {
      expandBox.classList.remove('hidden');
      const remaining = allFiltered.length - PAGE_LIMIT;
      loadMoreBtn.querySelector('span').textContent = `MOSTRA ALTRI ${remaining} LAVORI DELL'OFFICINA`;
      loadMoreBtn.onclick = () => {
        STATE.portfolioExpanded = true;
        renderPortfolio(filterCategory);
      };
    }
  } else {
    if (expandBox) expandBox.classList.add('hidden');
  }

  itemsToRender.forEach(item => {
    const card = document.createElement('article');
    card.className = 'portfolio-item';
    card.setAttribute('data-id', item.id);

    const hasDualSlider = Boolean(
      item.beforeImg &&
      item.afterImg &&
      item.beforeImg.trim() !== '' &&
      item.afterImg.trim() !== '' &&
      item.beforeImg !== item.afterImg
    );

    const afterSrc = item.afterImg || 'hero_ducati_999.jpg';

    let stageHtml = '';
    if (hasDualSlider) {
      const beforeSrc = item.beforeImg;
      stageHtml = `
        <div class="slider-stage" data-slider-id="${item.id}">
          <img src="${beforeSrc}" alt="Prima: ${escapeHtml(item.title)}" class="stage-img img-before" loading="lazy" />
          <img src="${afterSrc}" alt="Dopo: ${escapeHtml(item.title)}" class="stage-img img-after" loading="lazy" />
          <div class="laser-handle">
            <div class="handle-center-puck">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="m9 18-6-6 6-6M15 6l6 6-6 6"/>
              </svg>
            </div>
          </div>
          <span class="ribbon-tag ribbon-before">PRIMA</span>
          <span class="ribbon-tag ribbon-after">DOPO</span>
        </div>
      `;
    } else {
      stageHtml = `
        <div class="single-work-stage">
          <img src="${afterSrc}" alt="${escapeHtml(item.title)}" class="single-img" loading="lazy" />
          <span class="ribbon-tag ribbon-single">LAVORO ESEGUITO</span>
        </div>
      `;
    }

    card.innerHTML = `
      ${stageHtml}
      <div class="portfolio-details">
        <div class="portfolio-header-row">
          <span class="portfolio-bike-badge">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            ${escapeHtml(item.model || 'Moto Stradale')}
          </span>
          <span class="portfolio-date">${escapeHtml(item.date || '')}</span>
        </div>
        <h3 class="portfolio-title">${escapeHtml(item.title)}</h3>
        <p class="portfolio-notes">${escapeHtml(item.notes || '')}</p>
      </div>
    `;

    container.appendChild(card);
    if (hasDualSlider) {
      setupSliderInteraction(card.querySelector('.slider-stage'));
    }
  });
}

/**
 * Gestione interattiva Pointer Events (mouse, touch, stylus) per il confronto Prima/Dopo
 * con ResizeObserver per mantenere clip-path e maniglia sincronizzati su qualsiasi resize/rotazione.
 */
function setupSliderInteraction(stage) {
  if (!stage) return;

  const imgAfter = stage.querySelector('.img-after');
  const handle = stage.querySelector('.laser-handle');
  if (!imgAfter || !handle) return;

  let currentPct = 50;
  let activePointerId = null;

  function applyPct(pct) {
    currentPct = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 50));
    imgAfter.style.clipPath = `inset(0 0 0 ${currentPct}%)`;
    handle.style.left = `${currentPct}%`;
  }

  function updateSliderFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const x = clientX - rect.left;
    applyPct((x / rect.width) * 100);
  }

  function endDrag(e) {
    if (activePointerId === null) return;
    if (e && typeof e.pointerId === 'number' && e.pointerId !== activePointerId) return;
    try {
      if (stage.hasPointerCapture && stage.hasPointerCapture(activePointerId)) {
        stage.releasePointerCapture(activePointerId);
      }
    } catch (_) {}
    activePointerId = null;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    activePointerId = e.pointerId;
    try {
      if (stage.setPointerCapture) stage.setPointerCapture(activePointerId);
    } catch (_) {}
    updateSliderFromClientX(e.clientX);
  });

  stage.addEventListener('pointermove', (e) => {
    if (activePointerId === null || e.pointerId !== activePointerId) return;
    updateSliderFromClientX(e.clientX);
  });

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);

  SLIDER_STATES.set(stage, {
    sync: () => applyPct(currentPct)
  });

  const ro = ensureSliderResizeObserver();
  if (ro) ro.observe(stage);

  applyPct(currentPct);
}

// =========================================================
// 6. PORTFOLIO FILTER BUTTONS
// =========================================================
function setupFilterListeners() {
  const filterButtons = document.querySelectorAll('.filter-chip');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.getAttribute('data-filter') || 'tutti';
      renderPortfolio(cat);
    });
  });
}

// =========================================================
// 7. MODALE PREVENTIVO & WHATSAPP GENERATOR
// =========================================================
function setupQuoteModal() {
  const modal = document.getElementById('modal-quote');
  const openButtons = [
    document.getElementById('btn-open-quote'),
    document.getElementById('btn-mobile-quote'),
    document.getElementById('btn-hero-config')
  ];
  const closeBtn = document.getElementById('btn-close-quote');
  const quoteForm = document.getElementById('quote-form');
  const waBtn = document.getElementById('btn-quote-wa');

  function openModal() {
    if (modal) modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  openButtons.forEach(btn => {
    if (btn) btn.addEventListener('click', openModal);
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });

  // Direct WhatsApp Button inside Modal
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      const bike = document.getElementById('qf-bike').value.trim() || 'la mia moto';
      const serviceSelect = document.getElementById('qf-service');
      const serviceText = serviceSelect && serviceSelect.selectedIndex >= 0 ? serviceSelect.options[serviceSelect.selectedIndex].text : 'Intervento Estetico';
      const text = encodeURIComponent(`Ciao ColorBike! Vorrei informazioni e un preventivo per "${serviceText}" sulla mia ${bike}. Vi invio in allegato anche le foto per una stima precisa.`);
      window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${text}`, '_blank');
    });
  }

  // Form Submit
  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('qf-name').value.trim();
      const phone = document.getElementById('qf-phone').value.trim();
      const bike = document.getElementById('qf-bike').value.trim();
      const serviceSelect = document.getElementById('qf-service');
      const serviceText = serviceSelect && serviceSelect.selectedIndex >= 0 ? serviceSelect.options[serviceSelect.selectedIndex].text : 'Intervento Estetico';
      const details = document.getElementById('qf-details').value.trim();

      const message = `Richiesta Preventivo ColorBike:\nNome: ${name}\nTel: ${phone}\nMoto: ${bike}\nIntervento: ${serviceText}\nDettagli: ${details}\n\n[Allego le foto della moto / serbatoio per una stima precisa]`;
      const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

      showToast('Richiesta inviata! Reindirizzamento a WhatsApp...');
      setTimeout(() => {
        window.open(waUrl, '_blank');
        closeModal();
        quoteForm.reset();
      }, 1000);
    });
  }

  // Quick form in footer
  const quickForm = document.getElementById('quick-contact-form');
  if (quickForm) {
    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('q-name').value.trim();
      const phone = document.getElementById('q-phone').value.trim();
      const msg = document.getElementById('q-message').value.trim();

      const waUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`Ciao ColorBike, sono ${name} (Tel: ${phone}). ${msg}`)}`;
      showToast('Apertura WhatsApp...');
      window.open(waUrl, '_blank');
      quickForm.reset();
    });
  }
}

// =========================================================
// 8. PANNELLO ADMIN & NO-CODE CMS
// =========================================================
function setupAdminPanel() {
  const panel = document.getElementById('admin-panel');
  if (!panel) return;
  const triggerGear = document.getElementById('btn-admin-trigger');
  const triggerBottom = document.getElementById('btn-admin-bottom');
  const closeBtn = document.getElementById('btn-close-admin');
  const pinInputs = document.querySelectorAll('.pin-digit');
  const pinSubmitBtn = document.getElementById('btn-pin-submit');
  const pinError = document.getElementById('pin-error-msg');
  const pinView = document.getElementById('admin-pin-view');
  const dashView = document.getElementById('admin-dashboard-view');
  const sessionBadge = document.getElementById('admin-session-badge');

  function openAdmin() {
    panel.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (STATE.isAdminUnlocked) {
      pinView.classList.add('hidden');
      dashView.classList.remove('hidden');
      sessionBadge.textContent = 'SESSIONE AMMINISTRATORE ATTIVA';
      sessionBadge.style.color = '#22c55e';
      populateAdminViews();
    } else {
      pinView.classList.remove('hidden');
      dashView.classList.add('hidden');
      sessionBadge.textContent = 'AUTENTICAZIONE RICHIESTA';
      sessionBadge.style.color = 'var(--red-racing)';
      setTimeout(() => {
        if (pinInputs[0]) pinInputs[0].focus();
      }, 100);
    }
  }

  function closeAdmin() {
    panel.classList.add('hidden');
    document.body.style.overflow = '';
  }

  window.openAdminPanel = openAdmin;
  window.closeAdminPanel = closeAdmin;

  if (triggerGear) triggerGear.addEventListener('click', openAdmin);
  if (triggerBottom) triggerBottom.addEventListener('click', openAdmin);
  if (closeBtn) closeBtn.addEventListener('click', closeAdmin);

  // Shortcut Ctrl + Shift + A
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      if (panel.classList.contains('hidden')) {
        openAdmin();
      } else {
        closeAdmin();
      }
    }
    if (e.key === 'Escape' && panel && !panel.classList.contains('hidden')) {
      closeAdmin();
    }
  });

  // PIN Inputs auto-jump
  pinInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const val = e.target.value.replace(/[^0-9]/g, '');
      input.value = val;
      if (val && idx < pinInputs.length - 1) {
        pinInputs[idx + 1].focus();
      }
      if (idx === pinInputs.length - 1 && val) {
        checkEnteredPin();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) {
        pinInputs[idx - 1].focus();
      }
      if (e.key === 'Enter') {
        checkEnteredPin();
      }
    });
  });

  if (pinSubmitBtn) pinSubmitBtn.addEventListener('click', checkEnteredPin);

  function checkEnteredPin() {
    let entered = '';
    pinInputs.forEach(i => entered += i.value);

    const actualPin = getStoredPin();
    if (entered === actualPin) {
      STATE.isAdminUnlocked = true;
      pinError.classList.add('hidden');
      pinView.classList.add('hidden');
      dashView.classList.remove('hidden');
      sessionBadge.textContent = 'SESSIONE AMMINISTRATORE ATTIVA';
      sessionBadge.style.color = '#22c55e';

      // Mostra pulsante aggiungi lavoro rapido nella pagina
      const quickAdd = document.getElementById('admin-portfolio-quick-add');
      if (quickAdd) quickAdd.classList.remove('hidden');

      showToast('Accesso Amministratore Eseguito!');
      populateAdminViews();
    } else {
      pinError.classList.remove('hidden');
      pinInputs.forEach(i => i.value = '');
      if (pinInputs[0]) pinInputs[0].focus();
    }
  }

  // Admin Tabs Navigation
  const tabButtons = document.querySelectorAll('.admin-tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');
      switchAdminTab(targetId);
    });
  });

  // Pulsante Aggiungi rapido lavoro
  const btnQuickAdd = document.getElementById('btn-quick-add-work');
  if (btnQuickAdd) {
    btnQuickAdd.addEventListener('click', () => {
      openAdmin();
      switchAdminTab('tab-portfolio');
    });
  }

  // Setup Form Servizi Edit
  setupServiceEditor();

  // Setup Form Upload Lavori
  setupPortfolioUpload();

  // Setup Export / Import
  setupExportImport();
}

function switchAdminTab(tabId) {
  STATE.activeAdminTab = tabId;
  document.querySelectorAll('.admin-tab-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
  });
  document.querySelectorAll('.admin-tab-content').forEach(c => {
    c.classList.toggle('active', c.id === tabId);
  });
}

// Popola le viste admin
function populateAdminViews() {
  renderAdminServicesList();
  renderAdminPortfolioList();
}

// =========================================================
// 9. GESTIONE SERVIZI DALL'ADMIN (EDIT SLOT)
// =========================================================
function renderAdminServicesList() {
  const list = document.getElementById('admin-services-list');
  if (!list || !STATE.data || !STATE.data.services) return;

  list.innerHTML = '';
  STATE.data.services.forEach((s, idx) => {
    const item = document.createElement('div');
    item.className = 'admin-slot-item';
    const statusText = s.status === 'active' ? '[ATTIVO]' : '[VUOTO]';
    item.innerHTML = `
      <div class="slot-item-info">
        <h5>Slot ${idx + 1}: ${escapeHtml(s.title)}</h5>
        <span class="slot-item-status">${statusText}</span>
      </div>
      <button type="button" class="btn-racing-ghost" data-slot-id="${s.id}">MODIFICA</button>
    `;

    item.querySelector('button').addEventListener('click', () => {
      openServiceEditor(s.id);
    });

    list.appendChild(item);
  });
}

function openServiceEditor(slotId) {
  const box = document.getElementById('service-editor-box');
  const service = STATE.data.services.find(s => s.id === Number(slotId));
  if (!service || !box) return;

  box.classList.remove('hidden');
  document.getElementById('editor-service-title').textContent = `MODIFICA SLOT #${service.id}`;
  document.getElementById('edit-service-id').value = service.id;
  document.getElementById('edit-service-status').value = service.status;
  document.getElementById('edit-service-icon').value = service.icon || 'spray';
  document.getElementById('edit-service-name').value = service.title;
  document.getElementById('edit-service-desc').value = service.description;
  document.getElementById('edit-service-tags').value = (service.tags || []).join(', ');

  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setupServiceEditor() {
  const form = document.getElementById('form-service-edit');
  const cancelBtn = document.getElementById('btn-cancel-service-edit');
  const box = document.getElementById('service-editor-box');

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      box.classList.add('hidden');
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('edit-service-id').value);
      const target = STATE.data.services.find(s => s.id === id);
      if (!target) return;

      target.status = document.getElementById('edit-service-status').value;
      target.icon = document.getElementById('edit-service-icon').value;
      target.title = document.getElementById('edit-service-name').value.trim();
      target.description = document.getElementById('edit-service-desc').value.trim();

      const rawTags = document.getElementById('edit-service-tags').value;
      target.tags = rawTags.split(',').map(t => t.trim()).filter(Boolean);

      saveStateToStorage();
      renderServices();
      renderAdminServicesList();
      box.classList.add('hidden');
      showToast('Servizio aggiornato con successo!');
    });
  }
}

// =========================================================
// 10. UPLOAD LAVORI PRIMA & DOPO
// =========================================================
function setupPortfolioUpload() {
  const form = document.getElementById('form-add-portfolio');
  const fileBefore = document.getElementById('file-before');
  const fileAfter = document.getElementById('file-after');
  const urlBefore = document.getElementById('url-before');
  const urlAfter = document.getElementById('url-after');
  const prevBefore = document.getElementById('img-preview-before');
  const prevAfter = document.getElementById('img-preview-after');

  // Preview helper
  function handleImageFile(file, imgEl, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      imgEl.src = e.target.result;
      imgEl.classList.remove('hidden');
      imgEl.previousElementSibling.classList.add('hidden');
      callback(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  if (fileBefore) {
    fileBefore.addEventListener('change', (e) => {
      handleImageFile(e.target.files[0], prevBefore, (dataUrl) => {
        STATE.beforeImgData = dataUrl;
        if (urlBefore) urlBefore.value = '';
      });
    });
  }

  if (fileAfter) {
    fileAfter.addEventListener('change', (e) => {
      handleImageFile(e.target.files[0], prevAfter, (dataUrl) => {
        STATE.afterImgData = dataUrl;
        if (urlAfter) urlAfter.value = '';
      });
    });
  }

  if (urlBefore) {
    urlBefore.addEventListener('input', () => {
      if (urlBefore.value.trim()) {
        prevBefore.src = urlBefore.value.trim();
        prevBefore.classList.remove('hidden');
        prevBefore.previousElementSibling.classList.add('hidden');
        STATE.beforeImgData = urlBefore.value.trim();
      }
    });
  }

  if (urlAfter) {
    urlAfter.addEventListener('input', () => {
      if (urlAfter.value.trim()) {
        prevAfter.src = urlAfter.value.trim();
        prevAfter.classList.remove('hidden');
        prevAfter.previousElementSibling.classList.add('hidden');
        STATE.afterImgData = urlAfter.value.trim();
      }
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const title = document.getElementById('work-title').value.trim();
      const model = document.getElementById('work-model').value.trim();
      const category = document.getElementById('work-category').value;
      const date = document.getElementById('work-date').value || new Date().toISOString().split('T')[0];
      const notes = document.getElementById('work-notes').value.trim();

      const beforeImg = STATE.beforeImgData || 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1200&q=80';
      const afterImg = STATE.afterImgData || 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=80';

      const newWork = {
        id: Date.now(),
        title,
        model,
        category,
        date,
        notes,
        beforeImg,
        afterImg
      };

      STATE.data.portfolio.unshift(newWork);
      saveStateToStorage();
      renderPortfolio(STATE.activeFilter);
      renderAdminPortfolioList();

      form.reset();
      prevBefore.classList.add('hidden');
      prevBefore.previousElementSibling.classList.remove('hidden');
      prevAfter.classList.add('hidden');
      prevAfter.previousElementSibling.classList.remove('hidden');
      STATE.beforeImgData = null;
      STATE.afterImgData = null;

      showToast('Nuovo lavoro pubblicato con successo nella Gallery!');
    });
  }
}

function renderAdminPortfolioList() {
  const container = document.getElementById('works-mgmt-list');
  if (!container || !STATE.data || !STATE.data.portfolio) return;

  container.innerHTML = '';
  STATE.data.portfolio.forEach(item => {
    const row = document.createElement('div');
    row.className = 'work-mgmt-row';
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(item.title)}</strong> (${escapeHtml(item.model)}) — <em>${escapeHtml(item.category)}</em>
      </div>
      <button type="button" class="btn-racing-ghost" style="color: #ef4444; border-color: #ef4444;" data-id="${item.id}">ELIMINA</button>
    `;

    row.querySelector('button').addEventListener('click', () => {
      if (confirm(`Sei sicuro di voler eliminare "${item.title}"?`)) {
        STATE.data.portfolio = STATE.data.portfolio.filter(p => p.id !== item.id);
        saveStateToStorage();
        renderPortfolio(STATE.activeFilter);
        renderAdminPortfolioList();
        showToast('Lavoro rimosso dal portfolio.');
      }
    });

    container.appendChild(row);
  });
}

// =========================================================
// 11. PERSISTENZA ED ESPORTAZIONE DATA.JSON
// =========================================================
function setupExportImport() {
  const exportBtn = document.getElementById('btn-export-json');
  const importInput = document.getElementById('input-import-json');
  const pinInput = document.getElementById('input-new-pin');
  const pinSaveBtn = document.getElementById('btn-save-new-pin');

  // Export JSON
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      if (!STATE.data) return;
      const exportPayload = {
        meta: STATE.data.meta || {},
        services: STATE.data.services || [],
        portfolio: STATE.data.portfolio || [],
        adminPin: getStoredPin()
      };

      const jsonStr = JSON.stringify(exportPayload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('File data.json scaricato! Sostituiscilo nella cartella del sito.');
    });
  }

  // Import JSON
  if (importInput) {
    importInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (parsed && parsed.services && parsed.portfolio) {
            STATE.data = parsed;
            if (parsed.adminPin) {
              localStorage.setItem(CONFIG.pinStorageKey, parsed.adminPin);
            }
            saveStateToStorage();
            renderServices();
            renderPortfolio(STATE.activeFilter);
            populateAdminViews();
            showToast('Configurazione data.json importata con successo!');
          } else {
            alert('Formato file JSON non valido. Assicurati che contenga services e portfolio.');
          }
        } catch (err) {
          alert('Errore nella lettura del file JSON: ' + err.message);
        }
      };
      reader.readAsText(file);
    });
  }

  // Change PIN
  if (pinSaveBtn && pinInput) {
    pinSaveBtn.addEventListener('click', () => {
      const newPin = pinInput.value.trim();
      if (newPin.length >= 4) {
        localStorage.setItem(CONFIG.pinStorageKey, newPin);
        if (STATE.data) STATE.data.adminPin = newPin;
        saveStateToStorage();
        pinInput.value = '';
        showToast(`PIN aggiornato con successo a: ${newPin}`);
      } else {
        alert('Il PIN deve contenere almeno 4 cifre.');
      }
    });
  }
}

// =========================================================
// 12. NAVBAR SCROLL & MOBILE DRAWER
// =========================================================

// =========================================================
// 12B. SCROLL TO TOP HUD BUTTON
// =========================================================
function setupScrollToTop() {
  const btnTop = document.getElementById('btn-back-to-top');
  if (!btnTop) return;

  let ticking = false;
  function updateVisibility() {
    ticking = false;
    if (window.scrollY > 300) {
      btnTop.classList.remove('hidden');
    } else {
      btnTop.classList.add('hidden');
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateVisibility);
    }
  }, { passive: true });

  updateVisibility();

  btnTop.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}

// =========================================================
// 12C. PRIVACY, COOKIE POLICY & COOKIE BANNER HUD
// =========================================================
function updateCookieBannerOffset() {
  const banner = document.getElementById('cookie-banner');
  const isOpen = banner && !banner.classList.contains('hidden') && banner.style.display !== 'none';
  document.body.classList.toggle('cookie-banner-open', Boolean(isOpen));
  if (isOpen) {
    const h = Math.ceil(banner.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--cookie-banner-h', `${h}px`);
  } else {
    document.documentElement.style.setProperty('--cookie-banner-h', '0px');
  }
}

function acceptCookieConsent() {
  try {
    localStorage.setItem('colorbike_cookie_consent', 'accepted');
  } catch (e) {
    console.warn('LocalStorage non disponibile', e);
  }
  const banner = document.getElementById('cookie-banner');
  if (banner) {
    banner.classList.add('hidden');
    banner.style.display = 'none';
  }
  if (cookieBannerResizeObserver) cookieBannerResizeObserver.disconnect();
  updateCookieBannerOffset();
}
window.acceptCookieConsent = acceptCookieConsent;

function setupLegalAndPrivacy() {
  const modal = document.getElementById('modal-legal');
  const modalTitle = document.getElementById('modal-legal-title') || document.getElementById('legal-modal-title');
  const modalBody = document.querySelector('.legal-content-body') || document.getElementById('legal-content-body');
  const btnClose = document.getElementById('btn-close-legal');
  const btnConfirm = document.getElementById('btn-confirm-legal');
  const btnOpenPrivacy = document.getElementById('btn-open-privacy');
  const btnOpenCookie = document.getElementById('btn-open-cookie');
  const btnCookieInfo = document.getElementById('btn-cookie-info');
  const banner = document.getElementById('cookie-banner');
  const btnAcceptCookie = document.getElementById('btn-accept-cookie') || document.getElementById('btn-cookie-accept');

  const PRIVACY_HTML = `
    <h3>Informativa sul Trattamento dei Dati Personali (GDPR)</h3>
    <p>Ai sensi dell'art. 13 del Regolamento UE 2016/679 (GDPR), si informano i gentili utenti che i dati forniti spontaneamente tramite il modulo di richiesta preventivo o contatto telefonico e WhatsApp sono trattati esclusivamente per finalit&agrave; strettamente legate all'elaborazione del preventivo tecnico richiesto e alla gestione del rapporto di assistenza per i servizi di verniciatura e personalizzazione moto.</p>
    
    <h3>Titolare del Trattamento</h3>
    <p><strong>CARROZZERIA di GATTO VITTORIO</strong><br>
    P.IVA: 09180971211<br>
    Sede: Via Petraro 381, 80050 Santa Maria La Carit&agrave; (NA)<br>
    Recapito Telefonico & WhatsApp: +39 338 454 4717</p>

    <h3>Dati Trattati e Finalit&agrave;</h3>
    <ul>
      <li><strong>Nome e Recapito Telefonico:</strong> utilizzati unicamente per ricontattare il cliente e fornire il preventivo di spesa o chiarimenti tecnici.</li>
      <li><strong>Dettagli Veicolo & Fotografie:</strong> analizzati al solo scopo di stimare le ore di manodopera, i materiali di consumo e il ciclo termico di verniciatura o riparazione.</li>
    </ul>

    <h3>Conservazione e Diritti dell'Interessato</h3>
    <p>I dati non saranno in alcun caso ceduti a soggetti terzi o utilizzati per campagne pubblicitarie o newsletter automatizzate non richieste. L'utente ha il diritto in qualunque momento di richiedere la verifica, la rettifica o la cancellazione dei propri dati contattando direttamente il titolare tramite WhatsApp o recapito telefonico ufficiale.</p>
  `;

  const COOKIE_HTML = `
    <h3>Informativa Estesa sull'Utilizzo dei Cookie</h3>
    <p>Il presente sito web utilizza esclusivamente <strong>cookie tecnici e funzionali</strong> strettamente necessari a garantire la corretta navigazione, la visualizzazione dei contenuti grafici e la memorizzazione temporanea delle preferenze dell'utente (come la preferenza sul consenso cookie).</p>

    <h3>Tipologie di Cookie Utilizzati</h3>
    <ul>
      <li><strong>Cookie di Navigazione / Tecnici:</strong> garantiscono la normale fruizione del sito web e la visualizzazione interattiva dei componenti racing e della galleria lavori.</li>
      <li><strong>Storage Locale di Sessione:</strong> memorizza la scelta di consenso cookie per evitare la riproposizione continua dell'avviso.</li>
    </ul>

    <h3>Cookie di Profilazione e Terze Parti</h3>
    <p>Questo sito <strong>NON</strong> fa uso di cookie di profilazione commerciale n&eacute; di tracciamento pubblicitario o marketing mirato. I collegamenti esterni ai canali social (Instagram, TikTok, Facebook, LinkedIn) aprono i rispettivi canali in finestre separate gestite dalle rispettive piattaforme.</p>
    
    <h3>Gestione dei Cookie nel Browser</h3>
    <p>L'utente pu&ograve; in qualunque momento cancellare o disabilitare i cookie modificando le preferenze sulla privacy del proprio browser (Chrome, Safari, Firefox, Edge).</p>
  `;

  function openLegal(type) {
    if (!modal || !modalTitle || !modalBody) return;
    if (type === 'privacy') {
      modalTitle.textContent = 'INFORMATIVA PRIVACY';
      modalBody.innerHTML = PRIVACY_HTML;
    } else {
      modalTitle.textContent = 'COOKIE POLICY';
      modalBody.innerHTML = COOKIE_HTML;
    }
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeLegal() {
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  if (btnOpenPrivacy) btnOpenPrivacy.addEventListener('click', () => openLegal('privacy'));
  if (btnOpenCookie) btnOpenCookie.addEventListener('click', () => openLegal('cookie'));
  if (btnCookieInfo) btnCookieInfo.addEventListener('click', () => openLegal('cookie'));
  if (btnClose) btnClose.addEventListener('click', closeLegal);
  if (btnConfirm) btnConfirm.addEventListener('click', closeLegal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLegal();
    });
  }

  // Cookie Consent logic
  if (banner) {
    let consent = null;
    try {
      consent = localStorage.getItem('colorbike_cookie_consent');
    } catch (_) {}

    if (!consent) {
      banner.classList.remove('hidden');
      banner.style.display = 'block';
      if (typeof ResizeObserver !== 'undefined') {
        if (cookieBannerResizeObserver) cookieBannerResizeObserver.disconnect();
        cookieBannerResizeObserver = new ResizeObserver(() => updateCookieBannerOffset());
        cookieBannerResizeObserver.observe(banner);
      }
    } else {
      banner.classList.add('hidden');
      banner.style.display = 'none';
    }
    requestAnimationFrame(updateCookieBannerOffset);

    if (btnAcceptCookie) {
      btnAcceptCookie.addEventListener('click', acceptCookieConsent);
    }
  }
}

function setupNavigation() {
  const header = document.getElementById('navbar');
  const mobileToggle = document.getElementById('btn-mobile-toggle');
  const drawer = document.getElementById('mobile-drawer');

  function syncHeaderHeightVar() {
    if (!header) return;
    const h = Math.round(header.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty('--drawer-top', `${h}px`);
    }
  }

  function setDrawerOpen(open) {
    if (!drawer || !mobileToggle) return;
    drawer.classList.toggle('active', open);
    mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileToggle.setAttribute('aria-label', open ? 'Chiudi Menu' : 'Apri Menu');
  }

  // Scroll glassmorphism (throttled via rAF)
  if (header) {
    let ticking = false;
    function updateHeaderOnScroll() {
      ticking = false;
      header.classList.toggle('scrolled', window.scrollY > 40);
      syncHeaderHeightVar();
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateHeaderOnScroll);
      }
    }, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      if (headerResizeObserver) headerResizeObserver.disconnect();
      headerResizeObserver = new ResizeObserver(() => syncHeaderHeightVar());
      headerResizeObserver.observe(header);
    }

    updateHeaderOnScroll();
  }

  // Mobile drawer
  if (mobileToggle && drawer) {
    mobileToggle.addEventListener('click', () => {
      setDrawerOpen(!drawer.classList.contains('active'));
    });

    drawer.querySelectorAll('a, button').forEach(item => {
      item.addEventListener('click', () => {
        setDrawerOpen(false);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('active')) {
        setDrawerOpen(false);
      }
    });

    // Chiude automaticamente il drawer se il viewport torna in modalità desktop wide
    const wideMq = window.matchMedia('(min-width: 1141px)');
    const handleWideChange = (ev) => {
      if (ev.matches) setDrawerOpen(false);
    };
    if (wideMq.addEventListener) {
      wideMq.addEventListener('change', handleWideChange);
    } else if (wideMq.addListener) {
      wideMq.addListener(handleWideChange);
    }
  }

  // Sincronizza slider prima/dopo, subnav fade e cookie banner su orientamento/resize
  const handleViewportChange = () => {
    requestAnimationFrame(() => {
      syncHeaderHeightVar();
      syncAllSliders();
      updateSubnavFade();
      updateCookieBannerOffset();
    });
  };
  window.addEventListener('orientationchange', handleViewportChange, { passive: true });
  window.addEventListener('resize', handleViewportChange, { passive: true });

  // Dynamic Year in Footer
  const yearEl = document.getElementById('year-label');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

// =========================================================
// 13. TOAST NOTIFIER HELPER
// =========================================================
function showToast(message) {
  const toast = document.getElementById('toast-notifier');
  const text = document.getElementById('toast-text');
  if (!toast || !text) return;

  text.textContent = message;
  toast.classList.remove('hidden');

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3500);
}

// =========================================================
// 14. UTILITY ESCAPE HTML
// =========================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// =========================================================
// 15. FALLBACK DATA IN CASO DI DISCONNESSIONE ESTREMA
// =========================================================
function getFallbackData() {
  return {
    "meta": {
      "brand": "ColorBike",
      "subBrand": "CARROZZERIA di GATTO VITTORIO",
      "piva": "09180971211",
      "whatsapp": "+39 338 454 4717",
      "phone": "+39 338 454 4717",
      "address": "Via Petraro 381, 80050 Santa Maria La Carità (NA)",
      "socials": {
        "instagram": "https://www.instagram.com/color.bike/",
        "tiktok": "https://www.tiktok.com/@colorbike",
        "facebook": "https://www.facebook.com/p/Colorbike-100055205113946/?locale=it_IT"
      },
      "hours": {
        "weekdays": "Lun - Ven: 08:30 - 13:00 | 14:30 - 19:00",
        "saturday": "Sabato: 08:30 - 13:00",
        "sunday": "Domenica: Chiuso"
      },
      "version": "2.4.0"
    },
    "services": [
      {
        "id": 1,
        "status": "active",
        "icon": "spray",
        "title": "Verniciatura Moto e Scooter",
        "subtitle": "Ciclo termico a forno a 65°C",
        "description": "Verniciatura professionale a forno per qualsiasi moto stradale, maxiscooter e scooter. Ripristino tinte originali OEM a campione o a codice, finitura lucida a specchio o opaco profondo con trasparente antigraffio e massima protezione UV.",
        "tags": [
          "Tinte Originali OEM",
          "Moto & Scooter",
          "Trasparente Antigraffio"
        ]
      },
      {
        "id": 2,
        "status": "active",
        "icon": "flag",
        "title": "Grafiche Personalizzate",
        "subtitle": "Livree su misura e decalcomanie protette",
        "description": "Progettazione, intaglio e applicazione di livree su misura, loghi, tabelle porta numero, grafiche sportive e stradali. Sigillatura sotto trasparente per eliminare ogni scalino e garantire brillantezza e durata.",
        "tags": [
          "Livree su Misura",
          "Loghi Sotto Trasparente",
          "Wrapping & Decal"
        ]
      },
      {
        "id": 3,
        "status": "active",
        "icon": "brush",
        "title": "Aerografo & Cubicatura",
        "subtitle": "Lavorazioni artistiche a mano libera & idrostampa texture",
        "description": "Decorazioni artistiche ad aerografo di precisione assoluta eseguite artigianalmente a mano ed esclusiva cubicatura (water transfer printing): sfumature tridimensionali, effetti speciali, fiamme, stemmi o applicazione di texture fibra di carbonio (twill, forged), camouflage e finiture tecniche su serbatoi, carene, carter, specchietti e caschi, protette con trasparente 2K ad altissima resistenza.",
        "tags": [
          "Aerografia a Mano",
          "Cubicatura & Carbon Look",
          "Effetti 3D & Dettagli"
        ]
      },
      {
        "id": 4,
        "status": "active",
        "icon": "tuning",
        "title": "Personalizzazione Totale Moto",
        "subtitle": "Restyling estetico completo a 360°",
        "description": "Progetto completo di customizzazione estetica: restyling totale di moto stradali e maxiscooter. Combinazione esclusiva di verniciatura integrale con tinte speciali (metallizzate, perlate o opache), dettagli a contrasto e cerchi coordinati.",
        "tags": [
          "Restyling 360°",
          "Cambi Colore Integrali",
          "Custom Stradali Uniche"
        ]
      },
      {
        "id": 5,
        "status": "active",
        "icon": "helmet",
        "title": "Verniciatura Caschi",
        "subtitle": "Personalizzazione caschi moto & scooter",
        "description": "Verniciatura professionale e personalizzazione grafica per caschi integrali, modulari e jet. Ripristino colore, livree replica racing, aerografie, loghi, nomi e numeri pilota con vernici di alta gamma e trasparente ceramico ad altissima resistenza.",
        "tags": [
          "Caschi Integrali & Jet",
          "Livree Pilota Replica",
          "Trasparente Ultra-Resistente"
        ]
      },
      {
        "id": 6,
        "status": "active",
        "icon": "shield",
        "title": "Riparazione in caso di Incidenti",
        "subtitle": "Ripristino carene, saldatura plastiche & serbatoi",
        "description": "Gestione e ripristino completo del danno da incidente, caduta o scivolata: saldatura plastica molecolare per carene OEM in ABS, ricostruzione staffe e ganci rotti, raddrizzatura e stuccatura serbatoi, recupero o sostituzione pezzi danneggiati.",
        "tags": [
          "Saldatura Plastica ABS",
          "Ricostruzione Staffe",
          "Danni da Incidente"
        ]
      }
    ],
    "portfolio": [
      {
        "id": 1001,
        "title": "Ducati 999 Testastretta — Verniciatura Integrale Rosso Corsa",
        "model": "Ducati 999 Testastretta",
        "category": "moto-stradali",
        "date": "2026-11-12",
        "notes": "Verniciatura integrale a forno in Rosso Corsa Ducati originale a specchio. Dettagli telaio a traliccio e forcellone rifiniti, trasparente ceramico UHS ad altissima brillantezza.",
        "beforeImg": "",
        "afterImg": "img/portfolio/ducati_999_full.jpg"
      },
      {
        "id": 1002,
        "title": "Ducati Panigale V4 R — Livrea Special Blue & Silver Racing",
        "model": "Ducati Panigale V4 R",
        "category": "moto-stradali",
        "date": "2026-10-28",
        "notes": "Progetto esclusivo con livrea racing bicolore Blu Metallizzato Profondo e Argento Spazzolato su carene aerodinamiche e ali deportanti, con loghi Ducati Performance sotto trasparente.",
        "beforeImg": "",
        "afterImg": "img/portfolio/ducati_panigale_v4r.jpg"
      },
      {
        "id": 1003,
        "title": "Yamaha YZF-R1 — Special Edition Giallo Fluo & Akrapovic Carbon",
        "model": "Yamaha YZF-R1",
        "category": "moto-stradali",
        "date": "2026-11-09",
        "notes": "Progetto completo di verniciatura carene, cupolino e serbatoio in Giallo Fluo brillante multistrato ad alta visibilità con dettagli nero lucido, angel eyes e finitura protettiva antigraffio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/yamaha_r1_full.jpg"
      },
      {
        "id": 1004,
        "title": "Harley-Davidson Touring — Cambio Colore da Bianco a Nero",
        "model": "Harley-Davidson Street Glide / Bagger",
        "category": "custom-harley",
        "date": "2026-10-15",
        "notes": "Trasformazione radicale con cambio colore integrale: carrozzeria originale Bianco Perlato riverniciata completamente a forno in Nero Profondo Lucido con finitura a specchio su cupolino batwing, serbatoio e borse rigide laterali.",
        "beforeImg": "img/portfolio/harley_white.jpg",
        "afterImg": "img/portfolio/harley_black.jpg"
      },
      {
        "id": 1005,
        "title": "Ducati Monster — Cubicatura Idrostampa su Serbatoio",
        "model": "Ducati Monster",
        "category": "aerografo-cubicatura",
        "date": "2026-11-06",
        "notes": "Verniciatura serbatoio in Rosso Corsa con fascia centrale in cubicatura water transfer printing (texture tecnica ingranaggi / carbon look) protetta con trasparente 2K antigraffio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/ducati_monster_cubicatura.jpg"
      },
      {
        "id": 1006,
        "title": "Honda Africa Twin — Verde Smeraldo Perlato & Aerografia",
        "model": "Honda CRF1100L Africa Twin",
        "category": "aerografo-cubicatura",
        "date": "2026-10-18",
        "notes": "Personalizzazione estetica con vernice metallizzata cangiante Verde Smeraldo Perlato, sfumature scure ad aerografo e loghi grafici 1100 a contrasto sotto trasparente lucido.",
        "beforeImg": "",
        "afterImg": "img/portfolio/africa_twin_aerografo.jpg"
      },
      {
        "id": 1007,
        "title": "Piaggio Runner — Restyling Grigio Nardo & Nero Lucido",
        "model": "Piaggio / Gilera Runner",
        "category": "scooter",
        "date": "2026-11-02",
        "notes": "Personalizzazione bicolore con verniciatura scudo e manubrio in Grigio Nardo lucido e carene inferiori in Nero Profondo. Finitura coordinata e trasparente ultra-resistente.",
        "beforeImg": "",
        "afterImg": "img/portfolio/piaggio_runner_nardo.jpg"
      },
      {
        "id": 1008,
        "title": "Honda SH — Verniciatura Personalizzata Giallo Corsa & Nero",
        "model": "Honda SH 150 / 300",
        "category": "scooter",
        "date": "2026-10-22",
        "notes": "Verniciatura integrale scocca in Giallo Corsa brillante con sottoscocca e particolari in Nero Lucido a contrasto, decalcomanie SH coordinate e trasparente ad elevata brillantezza.",
        "beforeImg": "",
        "afterImg": "img/portfolio/honda_sh_yellow.jpg"
      },
      {
        "id": 1009,
        "title": "Harley-Davidson — Verniciatura Parafango & Filettatura Artigianale",
        "model": "Harley-Davidson Custom",
        "category": "custom-harley",
        "date": "2026-10-14",
        "notes": "Verniciatura in Blu Elettrico Metallizzato con doppio filetto bianco artigianale eseguito a mano e sigillatura a forno per la massima lucentezza e profondità.",
        "beforeImg": "",
        "afterImg": "img/portfolio/harley_blue_pinstripe.jpg"
      },
      {
        "id": 1010,
        "title": "Yamaha MT-01 — Personalizzazione Deep Grey & Black",
        "model": "Yamaha MT-01",
        "category": "moto-stradali",
        "date": "2026-10-05",
        "notes": "Restyling totale di maxi-naked: combinazione cromatica esclusiva con finitura satinata e lucida, cover serbatoio e codone coordinati.",
        "beforeImg": "",
        "afterImg": "img/portfolio/yamaha_mt01_custom.jpg"
      },
      {
        "id": 1011,
        "title": "Buell XB — Verniciatura Carene & Telaio",
        "model": "Buell XB12 / XB9",
        "category": "moto-stradali",
        "date": "2026-09-20",
        "notes": "Verniciatura completa airbox cover, cupolino e puntale motore con tinte resistenti agli sbalzi termici e massima aderenza su plastiche tecniche.",
        "beforeImg": "",
        "afterImg": "img/portfolio/buell_xb_custom.jpg"
      },
      {
        "id": 1012,
        "title": "Triumph — Serbatoio Bicolore Bordeaux Metallizzato & Argento",
        "model": "Triumph Classic / Speed",
        "category": "serbatoi",
        "date": "2026-09-12",
        "notes": "Verniciatura bicolore artigianale a forno con calotta superiore in Bordeaux Metallizzato profondo e fascia inferiore in Argento, sigillata con trasparente 2K lucido a specchio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/triumph_speed_custom.jpg"
      },
      {
        "id": 1013,
        "title": "Kawasaki Ninja — Verniciatura Carene & Puntale",
        "model": "Kawasaki Ninja",
        "category": "moto-stradali",
        "date": "2026-10-30",
        "notes": "Riverniciatura ad alta resistenza con ripristino staffe e finitura a specchio protetta contro detriti stradali e raggi UV.",
        "beforeImg": "",
        "afterImg": "img/portfolio/kawasaki_custom.jpg"
      },
      {
        "id": 1014,
        "title": "Honda CB Four d'Epoca — Serbatoio Oro Candy & Filetti Bianchi",
        "model": "Honda CB 500 / 750 Four Classic",
        "category": "serbatoi",
        "date": "2026-10-08",
        "notes": "Restauro conservativo e riverniciatura serbatoio storico in Oro Metallizzato Candy originale Honda con guance nero lucido e doppio filetto bianco di separazione.",
        "beforeImg": "",
        "afterImg": "img/portfolio/honda_four_gold.jpg"
      },
      {
        "id": 1015,
        "title": "Ducati — Serbatoio Bicolore Rosso Corsa & Alluminio Spazzolato",
        "model": "Ducati Monster / Streetfighter",
        "category": "serbatoi",
        "date": "2026-11-01",
        "notes": "Lavorazione bicolore artigianale: accostamento tra Rosso Corsa originale e inserto centrale in alluminio spazzolato con logo Ducati nero sigillato sotto trasparente 2K a specchio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_ducati_bicolore.jpg"
      },
      {
        "id": 1016,
        "title": "Triumph Classic — Bicolore Nero Lucido, Avorio & Filettatura Oro",
        "model": "Triumph Bonneville / Scrambler",
        "category": "serbatoi",
        "date": "2026-10-25",
        "notes": "Eleganza britannica senza tempo: livrea bicolore sagomata a cuore Nero Lucido e Bianco Avorio con filettatura oro artigianale perimetrale eseguita a mano.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_triumph_classic.jpg"
      },
      {
        "id": 1017,
        "title": "Triumph Thruxton — Sfumatura Black Cherry & Bordeaux Perlato",
        "model": "Triumph Thruxton / Speed Twin",
        "category": "serbatoi",
        "date": "2026-10-11",
        "notes": "Verniciatura sfumata dark: transizione da nero profondo a bordeaux scuro metallizzato con particelle perlate che si accendono alla luce del sole.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_triumph_cherry.jpg"
      },
      {
        "id": 1018,
        "title": "Honda Classic — Rosso Rubino Perlato Candy & Ali Storiche",
        "model": "Honda CB Classic",
        "category": "serbatoi",
        "date": "2026-09-28",
        "notes": "Verniciatura tristrato Candy Red con fondo metallico argento brillante e trasparente colorato per la massima profondità cromatica, completata con ali storiche Honda.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_honda_candy_red.jpg"
      },
      {
        "id": 1019,
        "title": "Honda Africa Twin — Livrea HRC Rally Dakar con Profilo Montagna",
        "model": "Honda Africa Twin 750 / 1000",
        "category": "serbatoi",
        "date": "2026-09-18",
        "notes": "Grafica racing replica Dakar: scomposizione geometrica a tre colori HRC (Blu Elettrico, Bianco Ghiaccio e Rosso Corsa) con profilo alpino ad alta precisione.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_africa_twin_rally.jpg"
      },
      {
        "id": 1020,
        "title": "BMW K100 — Ripristino Grafica Storica Bicolore",
        "model": "BMW K100 / R Series",
        "category": "serbatoi",
        "date": "2026-09-15",
        "notes": "Riparazione ammaccature, trattamento anticorrosivo interno ed esterno, verniciatura fedele al codice storico BMW con ripristino delle filettature bicolore sotto trasparente.",
        "beforeImg": "",
        "afterImg": "img/portfolio/bmw_k100_tank.jpg"
      },
      {
        "id": 1021,
        "title": "BMW K100 Cafe Racer — Finitura Bicolore Special & Loghi",
        "model": "BMW K100 Cafe Racer Special",
        "category": "serbatoi",
        "date": "2026-09-08",
        "notes": "Customizzazione per progetto cafe racer: linea bicolore dinamica che segue le spigolature caratteristiche del serbatoio a sogliola BMW, trasparente antigraffio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/tank_bmw_k100_caferacer.jpg"
      },
      {
        "id": 1022,
        "title": "Kawasaki Vintage — Serbatoio Bicolore Special con Filetti",
        "model": "Kawasaki Z / Classic",
        "category": "serbatoi",
        "date": "2026-09-02",
        "notes": "Stuccatura serbatoio, raddrizzatura botte da caduta e verniciatura bicolore con trasparente UHS ad alto spessore e lucidatura a mano.",
        "beforeImg": "",
        "afterImg": "img/portfolio/kawasaki_tank_special.jpg"
      },
      {
        "id": 1023,
        "title": "Yamaha YZF-R1 — Serbatoio Giallo Fluo & Dettagli Nero",
        "model": "Yamaha YZF-R1",
        "category": "serbatoi",
        "date": "2026-11-09",
        "notes": "Verniciatura ad alta visibilità in Giallo Fluo brillante multistrato con logo diapason Yamaha aerografato in nero lucido sotto trasparente antigraffio.",
        "beforeImg": "",
        "afterImg": "img/portfolio/yamaha_r1_fluo.jpg"
      }
    ],
    "adminPin": "0000",
    "subcategories": [
      {
        "id": "tutti",
        "label": "Tutti i Lavori"
      },
      {
        "id": "moto-stradali",
        "label": "Moto Stradali"
      },
      {
        "id": "scooter",
        "label": "Scooter & Maxiscooter"
      },
      {
        "id": "custom-harley",
        "label": "Custom & Harley"
      },
      {
        "id": "aerografo-cubicatura",
        "label": "Aerografo & Cubicatura"
      },
      {
        "id": "serbatoi",
        "label": "Serbatoi"
      }
    ]
  };
}

// =========================================================
// 16. BOOTSTRAP APPLICAZIONE
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupScrollToTop();
  setupLegalAndPrivacy();
  setupFilterListeners();
  setupQuoteModal();
  setupAdminPanel();
  initAppData();
});
