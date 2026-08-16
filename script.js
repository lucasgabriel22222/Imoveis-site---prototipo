/* ═══════════════════════════════════════════════════════
   VELORA — script.js
   Scroll scrubbing (video + canvas fallback), hero phases,
   stats exit, timeline, process reveal, lightbox, cursor…
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── rAF-throttled scroll ── */
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  function onScroll() {
    updateNav();
    updateHero();
    updateStatsExit();
    updateTimeline();
    updateProcess();
    ticking = false;
  }

  /* ════════════════════════════════════════════
     CURSOR
  ════════════════════════════════════════════ */
  const cursor       = document.getElementById('cursor');
  const cursorFollow = document.getElementById('cursorFollower');
  let mx = 0, my = 0, fx = 0, fy = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
  });

  (function cursorLoop() {
    fx += (mx - fx) * 0.1;
    fy += (my - fy) * 0.1;
    cursorFollow.style.left = fx + 'px';
    cursorFollow.style.top  = fy + 'px';
    requestAnimationFrame(cursorLoop);
  })();

  document.querySelectorAll('a,button,[data-hover]').forEach(el => {
    el.addEventListener('mouseenter', () => { cursor.classList.add('hover'); cursorFollow.classList.add('hover'); });
    el.addEventListener('mouseleave', () => { cursor.classList.remove('hover'); cursorFollow.classList.remove('hover'); });
  });

  /* ════════════════════════════════════════════
     NAV
  ════════════════════════════════════════════ */
  const nav      = document.getElementById('nav');
  const burger   = document.getElementById('navBurger');
  const mMenu    = document.getElementById('mobileMenu');
  const mClose   = document.getElementById('mobileClose');

  function updateNav() {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }
  burger?.addEventListener('click', () => mMenu.classList.add('open'));
  mClose?.addEventListener('click', () => mMenu.classList.remove('open'));
  document.querySelectorAll('.mobile-link').forEach(l => l.addEventListener('click', () => mMenu.classList.remove('open')));

  /* ════════════════════════════════════════════
     HERO — Video + Canvas fallback
  ════════════════════════════════════════════ */
  const heroScroll   = document.getElementById('heroScroll');
  const heroCanvas   = document.getElementById('heroCanvas');
  const heroVideo    = document.getElementById('heroVideo');
  const heroCopy     = document.getElementById('heroCopy');
  const heroPhase1   = document.getElementById('heroPhase1');
  const heroPhase2   = document.getElementById('heroPhase2');
  const heroPhase3   = document.getElementById('heroPhase3');
  const scrollIndi   = document.getElementById('scrollIndicator');
  const frameNumEl   = document.getElementById('frameNum');
  const frameTotEl   = document.getElementById('frameTot');

  const ctx = heroCanvas.getContext('2d');

  // ── Canvas sizing ──
  function resizeCanvas() {
    heroCanvas.width  = window.innerWidth;
    heroCanvas.height = window.innerHeight;
  }
  resizeCanvas();
  
  // Redraw on every resize (including fullscreen toggle)
  window.addEventListener('resize', () => {
    resizeCanvas();
    // Re-paint after a short delay so dimensions settle
    setTimeout(forceRedraw, 60);
  });

  // ── Frame-based fallback ──
  const TOTAL_FRAMES  = 120;
  const FRAME_PAD     = 3;
  const FRAME_PREFIX  = 'Assets/ezgif-frame-';
  const FRAME_EXT     = '.jpg';
  const images        = new Array(TOTAL_FRAMES).fill(null);
  let   framesLoaded  = 0;
  let   useVideoMode  = false;
  let   videoDuration = 0;
  let   lastDrawnIdx  = 0;  // for resize / fullscreen redraws

  function frameSrc(i) {
    return FRAME_PREFIX + String(i + 1).padStart(FRAME_PAD, '0') + FRAME_EXT;
  }

  // Draw logic
  function drawImage(img) {
    if (!img) return;
    const cw = heroCanvas.width, ch = heroCanvas.height;
    const nw = img.naturalWidth || img.videoWidth  || cw;
    const nh = img.naturalHeight|| img.videoHeight || ch;
    const scale = Math.max(cw / nw, ch / nh);
    const dw = nw * scale, dh = nh * scale;
    const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function loadFramesBatch(start, count) {
    for (let i = start; i < Math.min(start + count, TOTAL_FRAMES); i++) {
      const img = new Image();
      img.onload = () => {
        framesLoaded++;
        // Draw frame 0 immediately as the initial visible state
        if (i === 0 && !useVideoMode) { drawImage(img); lastDrawnIdx = 0; }
      };
      img.src = frameSrc(i);
      images[i] = img;
    }
  }

  function forceRedraw() {
    if (useVideoMode && heroVideo.readyState >= 2) {
      drawImage(heroVideo);
    } else if (images[lastDrawnIdx]) {
      drawImage(images[lastDrawnIdx]);
    } else if (images[0]) {
      drawImage(images[0]);
    }
  }

  // ── Load frame 0 IMMEDIATELY so canvas never shows blank ──
  loadFramesBatch(0, 1);                                   // frame 0 now
  setTimeout(() => loadFramesBatch(1, 9), 400);            // frames 1-9
  setTimeout(() => loadFramesBatch(10, TOTAL_FRAMES - 10), 1400); // rest

  // ── Try video ──
  heroVideo.addEventListener('loadedmetadata', () => {
    videoDuration = heroVideo.duration;
    if (videoDuration > 0) {
      useVideoMode = true;
      if (frameTotEl) frameTotEl.textContent = Math.round(videoDuration * 24);
    }
  });

  heroVideo.addEventListener('canplay', () => {
    if (useVideoMode) {
      // Video has first frame ready — switch from canvas to video element
      heroCanvas.style.display = 'none';
      heroVideo.style.display  = 'block';
    }
  });

  heroVideo.addEventListener('error', () => {
    useVideoMode = false;
  });

  // ── Fullscreen change — force canvas resize + redraw ──
  function onFullscreenChange() {
    setTimeout(() => {
      resizeCanvas();
      if (useVideoMode) {
        // Ensure video element stays visible
        heroVideo.style.display = 'block';
        heroCanvas.style.display = 'none';
      } else {
        forceRedraw();
      }
    }, 80);
  }
  document.addEventListener('fullscreenchange',       onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  document.addEventListener('mozfullscreenchange',    onFullscreenChange);

  // Continuous canvas draw for video mode
  (function videoCrawl() {
    if (useVideoMode && heroVideo.readyState >= 2) drawImage(heroVideo);
    requestAnimationFrame(videoCrawl);
  })();

  // ── Hero scroll update ──
  function updateHero() {
    if (!heroScroll) return;
    const scrollH  = heroScroll.offsetHeight - window.innerHeight;
    const progress = Math.max(0, Math.min(1, window.scrollY / scrollH));

    /* --- Render frame / video --- */
    if (useVideoMode && videoDuration > 0) {
      heroVideo.currentTime = progress * videoDuration;
      if (frameNumEl) frameNumEl.textContent = String(Math.round(progress * videoDuration * 24) + 1).padStart(2,'0');
    } else {
      const idx = Math.min(Math.floor(progress * TOTAL_FRAMES), TOTAL_FRAMES - 1);
      if (images[idx]) { drawImage(images[idx]); lastDrawnIdx = idx; }
      else if (images[lastDrawnIdx]) drawImage(images[lastDrawnIdx]); // hold last good frame
      if (frameNumEl) frameNumEl.textContent = String(idx + 1).padStart(2,'0');
    }

    /* --- Scroll indicator --- */
    scrollIndi?.classList.toggle('hidden', progress > 0.04);

    /* --- Hero copy fade out --- */
    if (heroCopy) {
      const copyP = Math.max(0, 1 - progress / 0.14);
      heroCopy.style.opacity   = copyP;
      heroCopy.style.transform = `translateY(${(1 - copyP) * -60}px)`;
    }

    /* --- Phases --- */
    heroPhase1?.classList.toggle('phase-active', progress >= 0.15 && progress < 0.46);
    heroPhase2?.classList.toggle('phase-active', progress >= 0.46 && progress < 0.74);
    heroPhase3?.classList.toggle('phase-active', progress >= 0.74);
  }

  /* ════════════════════════════════════════════
     STATS EXIT — 2 left, 2 right
  ════════════════════════════════════════════ */
  const statsSection = document.getElementById('sobre');
  const statItems    = document.querySelectorAll('.stat-item');

  function updateStatsExit() {
    if (!statsSection || statItems.length < 4) return;
    const rect = statsSection.getBoundingClientRect();
    const vh   = window.innerHeight;

    // exitProgress: 0 when section bottom at 75% vh, 1 when section bottom at top
    const exitP = Math.max(0, Math.min(1, 1 - rect.bottom / (vh * 0.75)));
    const eased = exitP * exitP; // ease in

    if (exitP > 0) {
      statItems[0].style.transform = `translateX(${-eased * 160}px)`;
      statItems[0].style.opacity   = String(1 - exitP * 1.2);
      statItems[1].style.transform = `translateX(${-eased * 80}px)`;
      statItems[1].style.opacity   = String(1 - exitP * 1.2);
      statItems[2].style.transform = `translateX(${eased * 80}px)`;
      statItems[2].style.opacity   = String(1 - exitP * 1.2);
      statItems[3].style.transform = `translateX(${eased * 160}px)`;
      statItems[3].style.opacity   = String(1 - exitP * 1.2);
    } else {
      statItems.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  }

  /* ════════════════════════════════════════════
     TIMELINE — diferenciais golden line
  ════════════════════════════════════════════ */
  const timelineCol  = document.getElementById('timelineCol');
  const timelineFill = document.getElementById('timelineFill');
  const tlItems      = document.querySelectorAll('[data-tl-item]');
  const tlDots       = document.querySelectorAll('.timeline-dot');
  const tlRevealed   = new Set();

  function updateTimeline() {
    if (!timelineCol || !timelineFill) return;
    const colRect = timelineCol.getBoundingClientRect();
    const vh      = window.innerHeight;

    const fillP = Math.max(0, Math.min(1,
      (vh * 0.8 - colRect.top) / colRect.height
    ));
    timelineFill.style.height = (fillP * 100) + '%';

    tlItems.forEach((item, i) => {
      if (tlRevealed.has(i)) return;
      const r = item.getBoundingClientRect();
      if (r.top + r.height * 0.4 < vh * 0.82) {
        tlRevealed.add(i);
        item.classList.add('tl-revealed');
        tlDots[i]?.classList.add('dot-active');
      }
    });
  }

  /* ════════════════════════════════════════════
     PROCESS — step-by-step reveal on scroll
  ════════════════════════════════════════════ */
  const processSteps  = document.querySelectorAll('[data-process-step]');
  const stepsRevealed = new Set();

  function updateProcess() {
    processSteps.forEach((step, i) => {
      if (stepsRevealed.has(i)) return;
      const r = step.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.80) {
        stepsRevealed.add(i);
        setTimeout(() => step.classList.add('step-revealed'), i * 150);
      }
    });
  }

  /* ════════════════════════════════════════════
     INTERSECTION OBSERVER — data-reveal
  ════════════════════════════════════════════ */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const delay = e.target.dataset.delay ? parseInt(e.target.dataset.delay) : 0;
        setTimeout(() => e.target.classList.add('revealed'), delay);
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));

  /* ════════════════════════════════════════════
     STAT COUNTERS
  ════════════════════════════════════════════ */
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el     = e.target;
      const target = parseInt(el.dataset.target);
      const dur    = 1800;
      const start  = Date.now();
      const tick   = () => {
        const prog = Math.min((Date.now() - start) / dur, 1);
        const ease = 1 - Math.pow(1 - prog, 3);
        el.textContent = Math.round(ease * target);
        if (prog < 1) requestAnimationFrame(tick);
      };
      tick();
      counterObserver.unobserve(el);
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-target]').forEach(el => counterObserver.observe(el));

  /* ════════════════════════════════════════════
     PROJECT PARALLAX
  ════════════════════════════════════════════ */
  const parallaxEl = document.querySelector('[data-parallax]');
  window.addEventListener('scroll', () => {
    if (!parallaxEl) return;
    const r = parallaxEl.getBoundingClientRect();
    const p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    parallaxEl.style.transform = `translateY(${(p - 0.5) * 60}px)`;
  }, { passive: true });

  /* ════════════════════════════════════════════
     INTERIORS LIGHTBOX
  ════════════════════════════════════════════ */
  const lightbox       = document.getElementById('lightbox');
  const lightboxImg    = document.getElementById('lightboxImg');
  const lightboxCap    = document.getElementById('lightboxCaption');
  const lightboxClose  = document.getElementById('lightboxClose');
  const lightboxBack   = document.getElementById('lightboxBackdrop');
  const lightboxPrev   = document.getElementById('lightboxPrev');
  const lightboxNext   = document.getElementById('lightboxNext');
  const expandBtns     = document.querySelectorAll('.interior-expand-btn');
  const interiorCards  = document.querySelectorAll('.interior-card');
  let   lbIndex        = 0;

  const lbData = Array.from(interiorCards).map(card => ({
    src:     card.querySelector('.interior-card-img')?.src || '',
    caption: card.querySelector('.interior-card-title')?.textContent || ''
  }));

  function openLightbox(i) {
    lbIndex = i;
    lightboxImg.src = lbData[i].src;
    if (lightboxCap) lightboxCap.textContent = lbData[i].caption;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }
  function lbNext() { openLightbox((lbIndex + 1) % lbData.length); }
  function lbPrev() { openLightbox((lbIndex - 1 + lbData.length) % lbData.length); }

  expandBtns.forEach((btn, i) => btn.addEventListener('click', () => openLightbox(i)));
  interiorCards.forEach((card, i) => {
    card.addEventListener('click', e => {
      if (e.target.closest('.interior-expand-btn')) return;
      openLightbox(i);
    });
  });
  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxBack?.addEventListener('click',  closeLightbox);
  lightboxNext?.addEventListener('click',  lbNext);
  lightboxPrev?.addEventListener('click',  lbPrev);
  document.addEventListener('keydown', e => {
    if (!lightbox?.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') lbNext();
    if (e.key === 'ArrowLeft')  lbPrev();
  });

  /* ════════════════════════════════════════════
     CONTACT FORM
  ════════════════════════════════════════════ */
  const form       = document.getElementById('contactForm');
  const submitBtn  = document.getElementById('submitBtn');
  const btnText    = submitBtn?.querySelector('.btn-text');
  const btnSpinner = document.getElementById('btnSpinner');
  const formSuc    = document.getElementById('formSuccess');

  form?.addEventListener('submit', e => {
    e.preventDefault();
    if (btnText)    btnText.classList.add('hidden');
    if (btnSpinner) btnSpinner.classList.remove('hidden');
    submitBtn.disabled = true;
    setTimeout(() => {
      if (btnText)    btnText.classList.remove('hidden');
      if (btnSpinner) btnSpinner.classList.add('hidden');
      submitBtn.disabled = false;
      formSuc?.classList.remove('hidden');
      form.reset();
      setTimeout(() => formSuc?.classList.add('hidden'), 5000);
    }, 1800);
  });

  /* ════════════════════════════════════════════
     INITIAL CALL
  ════════════════════════════════════════════ */
  updateNav();
  updateHero();

})();
