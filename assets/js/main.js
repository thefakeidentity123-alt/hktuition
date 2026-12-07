/**
 * H.K. Tuition — 1:1 Scroll-Scrubbed 3D Book, Particles & Tactile Micro-FX (v5.0)
 * Priority #1: SEO/CWV | #2: Security/DPDP | #3: Zero Snap-Back 3D Book + FX
 */

const HK_CONFIG = {
  GA4_MEASUREMENT_ID: 'G-XXXXXXXXXX',
  WHATSAPP_NUMBER: '917043314954',
  BRAND_NAME: 'H.K. Tuition'
};

const CLASS_DETAILS = {
  'Jr. KG to 4th Std': {
    faculty: 'Rajni Rathore (English & Maths doubts: Shivani Rathore)',
    subjects: 'All Subjects (Foundation Reading, Writing, Maths & School Homework)'
  },
  '5th to 8th Std': {
    faculty: 'Shivani Rathore',
    subjects: 'Science, Social Science (SS), English, Maths'
  },
  '9th & 10th Std': {
    faculty: 'Shivani Rathore',
    subjects: 'Science, Social Science (SS), English, Maths (Board Exam Prep)'
  },
  '11th & 12th Commerce': {
    faculty: 'Shivani Rathore',
    subjects: 'Accounts (A/C), Statistics (Stat), Economics (Eco), Business Admin (BA), English'
  },
  '11th & 12th Arts': {
    faculty: 'Shivani Rathore',
    subjects: 'Business Admin (BA), Economics (Eco), English, Psychology, Philosophy'
  }
};

const DESKTOP_SPREAD_LABELS = [
  'Cover · H.K. Tuition',
  'Spread 1 · Batch Finder & Jr. KG–10th',
  'Spread 2 · 11th–12th & Teachers',
  'Spread 3 · Student Life & FAQs',
  'Final Spread · Vatva Map & Demo'
];

const MOBILE_PAGE_LABELS = [
  'Cover · H.K. Tuition',
  'Page 1 · Batch Finder',
  'Page 2 · Jr. KG–10th',
  'Page 3 · 11th–12th & Batches',
  'Page 4 · Teachers',
  'Page 5 · Student Gallery',
  'Page 6 · Parent FAQs',
  'Page 7 · Vatva Map',
  'Back Cover · Free Demo'
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function trackEvent(eventName, params = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

function buildWhatsAppUrl(message) {
  return `https://wa.me/${HK_CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function scheduleAfterFirstPaint(fn) {
  window.requestAnimationFrame(() => {
    window.setTimeout(fn, 0);
  });
}

function scheduleIdleWork(fn) {
  window.requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn, { timeout: 250 });
    } else {
      window.setTimeout(fn, 60);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================================
     1. Accessible Light / Dark Theme Toggle (Theme preference ONLY — zero PII)
     ======================================================================== */
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeToggleLabel = document.getElementById('themeToggleLabel');
  const themeColorMeta = document.getElementById('themeColorMeta');

  function syncThemeUI(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#060913' : '#EEF2F7');
    }
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
      themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
    }
    if (themeToggleLabel) {
      themeToggleLabel.textContent = isDark ? 'Light' : 'Dark';
    }
  }

  syncThemeUI(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      syncThemeUI(next);
      try {
        localStorage.setItem('hk_theme', next);
      } catch (err) {
        // Ignore restricted storage
      }
      trackEvent('theme_toggle', { theme: next });
    });
  }

  /* ========================================================================
     2. 1:1 Scroll-Scrubbed 3D Book Engine (ZERO Snap-Back, Flexible Paper Bend)
     ======================================================================== */
  const track = document.getElementById('bookScrollTrack');
  const stage = document.getElementById('bookStage');
  const book3d = document.getElementById('book3d');
  const leaves = Array.from(document.querySelectorAll('.book-leaf'));
  const chapterTabs = Array.from(document.querySelectorAll('.chapter-tab'));
  const prevBtn = document.getElementById('prevPageBtn');
  const nextBtn = document.getElementById('nextPageBtn');
  const indicator = document.getElementById('spreadIndicator');
  const scrubFill = document.getElementById('scrubProgressFill');
  const coverFlipCue = document.getElementById('coverFlipCue');

  const desktopMQ = window.matchMedia('(min-width: 960px)');
  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  const leafPairs = leaves.map((leaf) => ({
    leaf,
    faces: Array.from(leaf.querySelectorAll('.page-face'))
  }));

  const allFaces = Array.from(document.querySelectorAll('.page-face'))
    .sort((a, b) => Number(a.dataset.faceIdx) - Number(b.dataset.faceIdx));

  const faceData = allFaces.map((el) => ({
    el,
    idx: Number(el.dataset.faceIdx),
    clip: el.querySelector('.page-viewport-clip'),
    inner: el.querySelector('.page-content-inner'),
    castShadow: el.querySelector('.page-cast-shadow'),
    curlSheen: el.querySelector('.page-curl-sheen'),
    kineticItems: Array.from(el.querySelectorAll('.kinetic-item'))
  }));

  let masterTl = null;
  let bookTrigger = null;
  let stopScrollFractions = [0];
  let activeStop = -1;
  let preferredFaceTarget = null;
  let lastKineticStop = 0;
  let scrollTweenRaf = 0;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  function isDesktopMode() {
    return desktopMQ.matches;
  }

  function layoutDomForViewport() {
    if (!book3d) return;
    const desktop = isDesktopMode();

    book3d.classList.toggle('is-mobile-book', !desktop);

    if (desktop) {
      leafPairs.forEach(({ leaf, faces }) => {
        leaf.style.display = '';
        faces.forEach((face) => {
          if (face.parentElement !== leaf) leaf.appendChild(face);
          face.style.transform = '';
          face.style.opacity = '';
          face.style.zIndex = '';
        });
      });
    } else {
      leafPairs.forEach(({ leaf }) => {
        leaf.style.display = 'none';
      });
      faceData.forEach(({ el }) => {
        if (el.parentElement !== book3d) book3d.appendChild(el);
      });
    }
  }

  function renderDesktopState(leafTurns) {
    if (!book3d) return;
    const openRatio = clamp(leafTurns[0] * 1.25, 0, 1);
    const shiftX = -25 * (1 - openRatio);
    book3d.style.transform = `translateX(${shiftX.toFixed(2)}%)`;
    book3d.style.setProperty('--book-open', openRatio.toFixed(3));
    book3d.classList.toggle('is-open', openRatio > 0.2);

    leafPairs.forEach(({ leaf }, lIdx) => {
      if (lIdx === leafPairs.length - 1) {
        leaf.style.transform = 'rotateY(0deg)';
        leaf.style.zIndex = '10';
        return;
      }

      const p = clamp(leafTurns[lIdx] || 0, 0, 1);
      const angle = -180 * p;
      const bend = Math.sin(p * Math.PI);
      const skew = -2.6 * Math.sin(p * Math.PI * 2);
      const scaleX = 1 - 0.045 * bend;
      const liftZ = 10 * bend;

      leaf.style.transform =
        `translateZ(${liftZ.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg) skewY(${skew.toFixed(2)}deg) scaleX(${scaleX.toFixed(4)})`;
      leaf.style.zIndex = p < 0.5 ? String(50 - lIdx * 10) : String(10 + lIdx * 10);

      // Update traveling curl sheen & underlying cast shadow
      const frontFace = faceData[lIdx * 2];
      const backFace = faceData[lIdx * 2 + 1];
      const nextFront = faceData[(lIdx + 1) * 2];

      if (frontFace && frontFace.curlSheen) {
        frontFace.curlSheen.style.opacity = (bend * 0.65).toFixed(3);
        frontFace.curlSheen.style.backgroundPosition = `${(100 - p * 100).toFixed(1)}% 0%`;
      }
      if (backFace && backFace.curlSheen) {
        backFace.curlSheen.style.opacity = (bend * 0.55).toFixed(3);
        backFace.curlSheen.style.backgroundPosition = `${(p * 100).toFixed(1)}% 0%`;
      }
      if (nextFront && nextFront.castShadow) {
        nextFront.castShadow.style.opacity = (0.34 * (1 - clamp(p * 1.45, 0, 1))).toFixed(3);
      }
    });
  }

  function renderMobileState(pageTurns) {
    if (!book3d) return;
    book3d.style.transform = '';
    book3d.classList.remove('is-open');

    faceData.forEach((face, fIdx) => {
      if (fIdx === faceData.length - 1) {
        face.el.style.transform = 'rotateY(0deg)';
        face.el.style.opacity = '1';
        face.el.style.zIndex = '10';
        const prevP = clamp(pageTurns[fIdx - 1] || 0, 0, 1);
        if (face.castShadow) {
          face.castShadow.style.opacity = (0.34 * (1 - clamp(prevP * 1.45, 0, 1))).toFixed(3);
        }
        return;
      }

      const p = clamp(pageTurns[fIdx] || 0, 0, 1);
      const angle = -180 * p;
      const bend = Math.sin(p * Math.PI);
      const skew = -2.4 * Math.sin(p * Math.PI * 2);
      const scaleX = 1 - 0.045 * bend;
      const fade = p > 0.52 ? clamp(1 - (p - 0.52) / 0.34, 0, 1) : 1;

      face.el.style.transform =
        `rotateY(${angle.toFixed(2)}deg) skewY(${skew.toFixed(2)}deg) scaleX(${scaleX.toFixed(4)})`;
      face.el.style.opacity = fade.toFixed(3);
      face.el.style.zIndex = p < 0.52 ? String(90 - fIdx * 8) : String(5 + fIdx);

      if (face.curlSheen) {
        face.curlSheen.style.opacity = (bend * 0.65).toFixed(3);
        face.curlSheen.style.backgroundPosition = `${(100 - p * 100).toFixed(1)}% 0%`;
      }
      if (face.castShadow && fIdx > 0) {
        const prevP = clamp(pageTurns[fIdx - 1] || 0, 0, 1);
        face.castShadow.style.opacity = (0.34 * (1 - clamp(prevP * 1.45, 0, 1))).toFixed(3);
      }
    });
  }

  function triggerKineticReveal(stopIdx) {
    if (reducedMotionMQ.matches || typeof window.gsap === 'undefined' || stopIdx === 0) return;
    const desktop = isDesktopMode();
    const visibleFaces = desktop
      ? (stopIdx === 4 ? [faceData[7], faceData[8]] : [faceData[stopIdx * 2 - 1], faceData[stopIdx * 2]])
      : [faceData[stopIdx]];

    visibleFaces.forEach((face) => {
      if (!face || face.kineticItems.length === 0) return;
      window.gsap.fromTo(
        face.kineticItems,
        { opacity: 0.25, y: 12, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.36,
          stagger: 0.04,
          ease: 'power2.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity'
        }
      );
    });
  }

  function syncUIForProgress(progress) {
    const desktop = isDesktopMode();
    const labels = desktop ? DESKTOP_SPREAD_LABELS : MOBILE_PAGE_LABELS;
    const maxStop = labels.length - 1;

    if (scrubFill) {
      scrubFill.style.width = `${(clamp(progress, 0, 1) * 100).toFixed(1)}%`;
    }

    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < stopScrollFractions.length; i++) {
      const d = Math.abs(progress - stopScrollFractions[i]);
      if (d < bestDist) {
        bestDist = d;
        closest = i;
      }
    }

    // Manage inert / pointer-events so only currently resting/visible face(s) take focus & clicks
    faceData.forEach((face) => {
      let visibleNow = false;
      if (desktop) {
        if (closest === 0) visibleNow = face.idx === 0;
        else if (closest === 4) visibleNow = face.idx === 7 || face.idx === 8;
        else visibleNow = face.idx === closest * 2 - 1 || face.idx === closest * 2;
      } else {
        visibleNow = face.idx === closest;
      }
      face.el.style.pointerEvents = visibleNow ? 'auto' : 'none';
      face.el.setAttribute('aria-hidden', String(!visibleNow));
      if ('inert' in face.el) face.el.inert = !visibleNow;
    });

    if (closest !== activeStop) {
      activeStop = closest;
      if (indicator) indicator.textContent = labels[closest];
      if (prevBtn) prevBtn.disabled = closest === 0;
      if (nextBtn) nextBtn.disabled = closest === maxStop;

      const desktopTabMap = [0, 1, 4, 5, 7];
      const targetTab = (desktop && preferredFaceTarget !== null && faceTargetToStop(preferredFaceTarget) === closest)
        ? preferredFaceTarget
        : (desktop ? desktopTabMap[closest] : closest);
      preferredFaceTarget = null;

      chapterTabs.forEach((tab) => {
        const tf = Number(tab.dataset.faceTarget);
        const isCurrentTab = desktop
          ? tf === targetTab
          : (tf === closest || (closest === 3 && tf === 2) || (closest === 8 && tf === 7));
        tab.classList.toggle('is-active', isCurrentTab);
        if (isCurrentTab) {
          tab.setAttribute('aria-current', 'page');
          const strip = tab.closest('.chapter-tabs-mobile');
          if (strip && strip.scrollWidth > strip.clientWidth) {
            const left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
            strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
          }
        } else {
          tab.removeAttribute('aria-current');
        }
      });

      if (closest !== lastKineticStop) {
        lastKineticStop = closest;
        triggerKineticReveal(closest);
      }
    }
  }

  function rebuildScrollTimeline() {
    if (!track || !book3d) return;

    if (bookTrigger) {
      bookTrigger.kill();
      bookTrigger = null;
    }
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }

    layoutDomForViewport();

    // Reset inner content scroll offsets before measuring
    faceData.forEach(({ inner }) => {
      if (inner) inner.style.transform = 'translateY(0px)';
    });

    if (reducedMotionMQ.matches) {
      stopScrollFractions = [0];
      faceData.forEach(({ el }) => {
        el.style.pointerEvents = 'auto';
        el.removeAttribute('aria-hidden');
        if ('inert' in el) el.inert = false;
      });
      return;
    }

    const desktop = isDesktopMode();
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({ paused: true });
    const stopTimes = [];

    if (desktop) {
      const leafTurns = [0, 0, 0, 0];
      renderDesktopState(leafTurns);

      for (let s = 0; s < 5; s++) {
        stopTimes.push(tl.duration());

        // Scroll taller inner page content smoothly before turning leaf
        const facesInSpread = s === 0 ? [0] : s === 4 ? [7, 8] : [s * 2 - 1, s * 2];
        facesInSpread.forEach((fIdx) => {
          const fd = faceData[fIdx];
          if (!fd || !fd.clip || !fd.inner) return;
          const overflow = Math.max(0, fd.inner.scrollHeight - fd.clip.clientHeight);
          if (overflow > 4) {
            tl.to(fd.inner, {
              y: -overflow,
              ease: 'none',
              duration: clamp(overflow / 280, 0.25, 0.85)
            });
          }
        });

        if (s < 4) {
          const proxy = { p: 0 };
          tl.to(proxy, {
            p: 1,
            ease: 'none',
            duration: 1,
            onUpdate: () => {
              leafTurns[s] = proxy.p;
              renderDesktopState(leafTurns);
            }
          });
        }
      }
    } else {
      const pageTurns = new Array(8).fill(0);
      renderMobileState(pageTurns);

      for (let f = 0; f < 9; f++) {
        stopTimes.push(tl.duration());

        const fd = faceData[f];
        if (fd && fd.clip && fd.inner) {
          const overflow = Math.max(0, fd.inner.scrollHeight - fd.clip.clientHeight);
          if (overflow > 4) {
            tl.to(fd.inner, {
              y: -overflow,
              ease: 'none',
              duration: clamp(overflow / 260, 0.25, 0.85)
            });
          }
        }

        if (f < 8) {
          const proxy = { p: 0 };
          tl.to(proxy, {
            p: 1,
            ease: 'none',
            duration: 1,
            onUpdate: () => {
              pageTurns[f] = proxy.p;
              renderMobileState(pageTurns);
            }
          });
        }
      }
    }

    const totalDur = Math.max(1, tl.duration());
    stopScrollFractions = stopTimes.map((t) => t / totalDur);
    track.style.minHeight = `${Math.max(460, Math.round(totalDur * 135))}vh`;
    masterTl = tl;

    // 1:1 Scrubbing with ZERO snap-back (snap: false)
    bookTrigger = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      animation: tl,
      scrub: 0.25,
      snap: false,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        syncUIForProgress(self.progress);
      }
    });

    ScrollTrigger.refresh();
    syncUIForProgress(bookTrigger.progress || 0);
  }

  function cancelScrollTween() {
    if (scrollTweenRaf) {
      window.cancelAnimationFrame(scrollTweenRaf);
      scrollTweenRaf = 0;
    }
  }

  function jumpToStop(stopIdx) {
    const maxStop = stopScrollFractions.length - 1;
    const idx = clamp(stopIdx, 0, maxStop);

    if (reducedMotionMQ.matches) {
      const targetEl = isDesktopMode() ? leaves[Math.min(idx, leaves.length - 1)] : allFaces[idx];
      if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = track.offsetTop + stopScrollFractions[idx] * maxScroll;

    cancelScrollTween();
    const startY = window.scrollY;
    const dist = targetY - startY;
    if (Math.abs(dist) < 2) {
      window.scrollTo(0, targetY);
      return;
    }

    const startTime = performance.now();
    const duration = 520;
    function step(now) {
      const t = clamp((now - startTime) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      window.scrollTo(0, startY + dist * eased);
      if (t < 1) {
        scrollTweenRaf = window.requestAnimationFrame(step);
      } else {
        scrollTweenRaf = 0;
      }
    }
    scrollTweenRaf = window.requestAnimationFrame(step);
  }

  function faceTargetToStop(faceTarget) {
    if (!isDesktopMode()) return clamp(faceTarget, 0, 8);
    if (faceTarget === 0) return 0;
    if (faceTarget === 1 || faceTarget === 2) return 1;
    if (faceTarget === 3 || faceTarget === 4) return 2;
    if (faceTarget === 5 || faceTarget === 6) return 3;
    return 4;
  }

  // Track scroll velocity for Ambient Particle drift
  window.addEventListener('scroll', () => {
    const nowY = window.scrollY;
    scrollVelocity = clamp(nowY - lastScrollY, -60, 60);
    lastScrollY = nowY;
  }, { passive: true });

  window.addEventListener('wheel', () => cancelScrollTween(), { passive: true });

  // Horizontal touch-drag scrubbing (1:1 live peel, ZERO snap-back on release!)
  if (book3d) {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartScroll = 0;
    let touchMode = null;
    let touchIgnored = true;

    book3d.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || reducedMotionMQ.matches) {
        touchIgnored = true;
        return;
      }
      const tag = e.target && e.target.tagName;
      if (['INPUT', 'SELECT', 'TEXTAREA', 'IFRAME'].includes(tag)) {
        touchIgnored = true;
        return;
      }
      cancelScrollTween();
      touchIgnored = false;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartScroll = window.scrollY;
      touchMode = null;
    }, { passive: true });

    book3d.addEventListener('touchmove', (e) => {
      if (touchIgnored || e.touches.length !== 1 || reducedMotionMQ.matches) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;

      if (!touchMode && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
        touchMode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'horizontal' : 'vertical';
      }

      if (touchMode === 'horizontal') {
        if (e.cancelable) e.preventDefault();
        const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
        const stepSize = maxScroll / Math.max(1, stopScrollFractions.length - 1);
        const bookW = Math.max(260, book3d.clientWidth);
        const nextY = clamp(touchStartScroll - (dx / bookW) * stepSize, track.offsetTop, track.offsetTop + maxScroll);
        window.scrollTo(0, nextY);
      }
    }, { passive: false });

    book3d.addEventListener('touchend', () => {
      touchIgnored = true;
      touchMode = null;
    }, { passive: true });
  }

  // Chapter Tabs, Cover Flip Cue, Prev/Next, Keyboard Arrows
  chapterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const faceTarget = Number(tab.dataset.faceTarget);
      preferredFaceTarget = faceTarget;
      const stopIdx = faceTargetToStop(faceTarget);
      jumpToStop(stopIdx);
      trackEvent('book_chapter_jump', { chapter: tab.textContent.trim() });
    });
  });

  if (coverFlipCue) {
    coverFlipCue.addEventListener('click', () => jumpToStop(1));
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', () => jumpToStop(Math.max(0, activeStop) - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => jumpToStop(Math.max(0, activeStop) + 1));
  }

  const lightbox = document.getElementById('photoLightbox');
  document.addEventListener('keydown', (e) => {
    if (lightbox && !lightbox.hidden) return;
    const active = document.activeElement;
    if (active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      jumpToStop(Math.max(0, activeStop) + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      jumpToStop(Math.max(0, activeStop) - 1);
    }
  });

  /* ========================================================================
     3. Quick Batch Finder (Safe DOM updates — zero innerHTML)
     ======================================================================== */
  const stdSelect = document.getElementById('selectorStd');
  const boardSelect = document.getElementById('selectorBoard');
  const mediumSelect = document.getElementById('selectorMedium');
  const previewBox = document.getElementById('selectorPreview');
  const selectorCta = document.getElementById('selectorWhatsAppCta');

  function updateSelector(fireEvent) {
    if (!stdSelect || !boardSelect || !mediumSelect || !previewBox || !selectorCta) return;
    const std = stdSelect.value;
    const board = boardSelect.value;
    const medium = mediumSelect.value;
    const info = CLASS_DETAILS[std];
    if (!info) return;

    previewBox.textContent = '';
    const d1 = document.createElement('div');
    const s1 = document.createElement('strong');
    s1.textContent = 'Subjects: ';
    d1.appendChild(s1);
    d1.appendChild(document.createTextNode(info.subjects));

    const d2 = document.createElement('div');
    d2.style.marginTop = '4px';
    const s2 = document.createElement('strong');
    s2.textContent = 'Faculty: ';
    d2.appendChild(s2);
    d2.appendChild(document.createTextNode(info.faculty));

    previewBox.appendChild(d1);
    previewBox.appendChild(d2);

    const msg =
      `Hello H.K. Tuition, I would like to book a Free Demo Class.\n` +
      `Class: ${std}\n` +
      `Board: ${board}\n` +
      `Medium: ${medium}\n` +
      `Please share available batch timings and fees.`;

    selectorCta.href = buildWhatsAppUrl(msg);

    if (fireEvent) {
      trackEvent('class_selector_change', {
        student_class: std,
        student_board: board,
        student_medium: medium
      });
    }
  }

  if (stdSelect && boardSelect && mediumSelect) {
    updateSelector(false);
    [stdSelect, boardSelect, mediumSelect].forEach((el) => {
      el.addEventListener('change', () => updateSelector(true));
    });
  }

  /* ========================================================================
     4. Accessible Bento Gallery Lightbox
     ======================================================================== */
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  let lastTrigger = null;

  function openLightbox(tile) {
    const img = tile.querySelector('img');
    const cap = tile.querySelector('figcaption');
    if (!img || !lightbox || !lightboxImg) return;
    lastTrigger = tile;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    if (lightboxCap && cap) lightboxCap.textContent = cap.textContent;
    lightbox.hidden = false;
    if (lightboxClose) lightboxClose.focus();
    trackEvent('gallery_photo_zoom', { photo: img.alt.slice(0, 60) });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  document.querySelectorAll('.bento-tile').forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile));
    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(tile);
      }
    });
  });

  if (lightboxClose && lightbox) {
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  /* ========================================================================
     5. FAQ Accordion & CRO CTA Tracking
     ======================================================================== */
  document.querySelectorAll('.faq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
      if (!expanded) {
        trackEvent('faq_toggle', { question: btn.textContent.trim().slice(0, 80) });
      }
      // Re-measure inner page heights cleanly if an FAQ stretches page height
      if (masterTl) {
        const prevY = window.scrollY;
        rebuildScrollTimeline();
        window.scrollTo(0, prevY);
      }
    });
  });

  document.querySelectorAll('[data-track="whatsapp"]').forEach((el) => {
    el.addEventListener('click', () => {
      trackEvent('whatsapp_cta_click', { cta_location: el.dataset.location || 'book' });
    });
  });

  document.querySelectorAll('[data-track="call"]').forEach((el) => {
    el.addEventListener('click', () => {
      trackEvent('call_cta_click', { cta_location: el.dataset.location || 'book' });
    });
  });

  /* ========================================================================
     6. DPDP Demo Inquiry Form (Zero PII Storage, Safe Popup Fallback)
     ======================================================================== */
  const inquiryForm = document.getElementById('demoInquiryForm');
  const formStatus = document.getElementById('formStatus');
  if (inquiryForm && formStatus) {
    inquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formStatus.className = 'form-status';
      formStatus.textContent = '';

      const parentName = document.getElementById('parentName').value.trim();
      const studentClass = document.getElementById('inquiryClass').value;
      const boardMedium = document.getElementById('inquiryBoardMedium').value;
      const preferredTime = document.getElementById('inquiryTiming').value;
      const dpdpConsent = document.getElementById('dpdpConsent').checked;

      if (!parentName || parentName.length < 2) {
        formStatus.textContent = 'Please enter parent or student name (at least 2 characters).';
        formStatus.classList.add('is-error');
        return;
      }

      if (!dpdpConsent) {
        formStatus.textContent = 'Please tick the DPDP consent checkbox before sending your inquiry.';
        formStatus.classList.add('is-error');
        return;
      }

      const msg =
        `Hello H.K. Tuition, I want to book a Free Demo Class.\n` +
        `Name: ${parentName}\n` +
        `Class: ${studentClass}\n` +
        `Board & Medium: ${boardMedium}\n` +
        `Preferred Batch: ${preferredTime}`;

      trackEvent('inquiry_form_submit', {
        student_class: studentClass,
        board_medium: boardMedium,
        preferred_batch: preferredTime
      });

      const waUrl = buildWhatsAppUrl(msg);
      const win = window.open(waUrl, '_blank', 'noopener,noreferrer');

      if (!win) {
        formStatus.classList.add('is-error');
        formStatus.appendChild(document.createTextNode('Pop-up blocked by browser. '));
        const link = document.createElement('a');
        link.href = waUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Tap here to open WhatsApp with your demo request';
        formStatus.appendChild(link);
      } else {
        formStatus.textContent = 'Opening WhatsApp with your demo request...';
        formStatus.classList.add('is-success');
        inquiryForm.reset();
      }
    });
  }

  /* ========================================================================
     7. Deferred Hydration After First Paint: GSAP Scrub + Particles + Micro-FX
     ======================================================================== */
  layoutDomForViewport();

  desktopMQ.addEventListener('change', () => {
    activeStop = -1;
    rebuildScrollTimeline();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => rebuildScrollTimeline(), 180);
  }, { passive: true });

  scheduleAfterFirstPaint(() => {
    rebuildScrollTimeline();
  });

  scheduleIdleWork(() => {

    // 7a. Cursor Spotlight Glow on Cards
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      }, { passive: true });
    });

    // 7b. Magnetic Pull on Primary Buttons (fine pointer devices)
    if (!reducedMotionMQ.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('.magnetic-btn').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        btn.addEventListener('pointerleave', () => {
          btn.style.transform = '';
        });
      });
    }

    // 7c. Expanding Click Ripple Wave (Safe DOM createElement — zero innerHTML)
    if (!reducedMotionMQ.matches) {
      document.querySelectorAll('.btn, .chapter-tab, .ctrl-btn, .bento-tile, .cover-flip-cue').forEach((el) => {
        el.addEventListener('pointerdown', (e) => {
          const rect = el.getBoundingClientRect();
          const size = Math.max(rect.width, rect.height);
          const wave = document.createElement('span');
          wave.className = 'click-ripple';
          wave.style.width = `${size}px`;
          wave.style.height = `${size}px`;
          wave.style.left = `${e.clientX - rect.left - size / 2}px`;
          wave.style.top = `${e.clientY - rect.top - size / 2}px`;
          el.appendChild(wave);
          window.setTimeout(() => wave.remove(), 540);
        }, { passive: true });
      });
    }

    // 7d. Lazy-Loaded Ambient Interactive Particle Canvas
    initAmbientParticles();
  });

  function initAmbientParticles() {
    const canvas = document.getElementById('ambientParticles');
    const saveData = navigator.connection && navigator.connection.saveData;
    if (!canvas || reducedMotionMQ.matches || saveData) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    const pointer = { x: -9999, y: -9999, active: false };

    const count = window.innerWidth < 768 ? 26 : 44;
    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00028,
      vy: (Math.random() - 0.5) * 0.00028 - 0.00012,
      r: 1.4 + Math.random() * 2.4,
      alpha: 0.22 + Math.random() * 0.38,
      accent: idx % 3 === 0
    }));

    function resizeCanvas() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      pointer.active = false;
    }, { passive: true });

    if (typeof IntersectionObserver !== 'undefined' && stage) {
      const observer = new IntersectionObserver((entries) => {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (isVisible && !rafId && !document.hidden) {
          rafId = window.requestAnimationFrame(tick);
        }
      }, { threshold: 0.02 });
      observer.observe(stage);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && isVisible && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    });

    function tick() {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      scrollVelocity *= 0.9;
      const scrollDrift = scrollVelocity * 0.00018;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy - scrollDrift;

        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
        if (p.y < -0.02) p.y = 1.02;
        if (p.y > 1.02) p.y = -0.02;

        let px = p.x * width;
        let py = p.y * height;

        if (pointer.active) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 115) {
            const push = (1 - dist / 115) * 14;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        if (isDark) {
          ctx.fillStyle = p.accent
            ? `rgba(251, 191, 36, ${p.alpha})`
            : `rgba(96, 165, 250, ${p.alpha})`;
        } else {
          ctx.fillStyle = p.accent
            ? `rgba(37, 99, 235, ${p.alpha * 0.8})`
            : `rgba(71, 85, 105, ${p.alpha * 0.65})`;
        }
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
  }
});
