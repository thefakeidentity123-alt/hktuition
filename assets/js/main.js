/* H.K. Tuition interactions: accessible filters, lightweight depth, and direct inquiries. */
(() => {
  const siteLoader = document.getElementById('siteLoader');
  if (siteLoader) {
    const loaderStartedAt = performance.now();
    let loaderDismissalQueued = false;

    const dismissSiteLoader = () => {
      if (loaderDismissalQueued) return;
      loaderDismissalQueued = true;
      const minimumDisplay = 520;
      const delay = Math.max(0, minimumDisplay - (performance.now() - loaderStartedAt));
      window.setTimeout(() => {
        siteLoader.classList.add('is-leaving');
        siteLoader.setAttribute('aria-hidden', 'true');
        window.setTimeout(() => { siteLoader.hidden = true; }, 460);
      }, delay);
    };

    const waitForHeroImage = (() => {
      const heroImage = document.querySelector('.hero-portrait');
      return heroImage && typeof heroImage.decode === 'function'
        ? heroImage.decode().catch(() => undefined)
        : Promise.resolve();
    })();

    const dismissWhenReady = () => {
      Promise.race([
        waitForHeroImage,
        new Promise((resolve) => window.setTimeout(resolve, 1000))
      ]).then(dismissSiteLoader);
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', dismissWhenReady, { once: true });
    } else {
      dismissWhenReady();
    }
    window.setTimeout(dismissSiteLoader, 1700);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const slowConnection = Boolean(connection && (connection.saveData || /^(slow-2g|2g)$/.test(connection.effectiveType || '')));
  const motionAvailable = !reducedMotion && !slowConnection;

  if (slowConnection) document.documentElement.setAttribute('data-motion', 'off');

  const trackEvent = (eventName, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, params);
  };

  const buildWhatsAppUrl = (message) => `https://wa.me/917043314954?text=${encodeURIComponent(message)}`;

  const themeToggle = document.getElementById('themeToggleBtn');
  const themeToggleLabel = document.getElementById('themeToggleLabel');
  const themeColorMeta = document.getElementById('themeColorMeta');

  function setTheme(theme, savePreference) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    if (themeColorMeta) themeColorMeta.setAttribute('content', normalized === 'dark' ? '#0B1220' : '#FAFBFD');
    if (themeToggle) {
      const isDark = normalized === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
    }
    if (themeToggleLabel) themeToggleLabel.textContent = normalized === 'dark' ? 'Light' : 'Dark';
    if (savePreference) {
      try {
        localStorage.setItem('hk_theme', normalized);
      } catch (error) {
        // Theme switching remains available when browser storage is disabled.
      }
    }
  }

  setTheme(document.documentElement.getAttribute('data-theme'), false);
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(nextTheme, true);
      trackEvent('theme_toggle', { theme: nextTheme });
    });
  }

  /* Filter course cards by class group and requested medium. */
  const selectedFilters = { stage: 'all', medium: 'all' };
  const filterGroups = Array.from(document.querySelectorAll('[data-filter-group]'));
  const courseCards = Array.from(document.querySelectorAll('[data-course]'));
  const filterResult = document.getElementById('filterResult');

  function updateCourses(fireEvent) {
    let visibleCount = 0;
    courseCards.forEach((card) => {
      const stages = card.dataset.stage.split(/\s+/);
      const mediums = card.dataset.medium.split(/\s+/);
      const stageMatches = selectedFilters.stage === 'all' || stages.includes(selectedFilters.stage);
      const mediumMatches = selectedFilters.medium === 'all' || mediums.includes(selectedFilters.medium);
      const visible = stageMatches && mediumMatches;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    if (filterResult) {
      const stageText = selectedFilters.stage === 'all' ? 'all class groups' : `the ${selectedFilters.stage} group`;
      const mediumText = selectedFilters.medium === 'all' ? 'all mediums' : `${selectedFilters.medium} medium`;
      filterResult.textContent = `Showing ${visibleCount} course ${visibleCount === 1 ? 'group' : 'groups'} for ${stageText} and ${mediumText}.`;
    }

    if (fireEvent) {
      trackEvent('batch_filter_use', {
        course_stage: selectedFilters.stage,
        course_medium: selectedFilters.medium
      });
    }
  }

  filterGroups.forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-filter-value]');
      if (!button || !group.contains(button)) return;
      const groupName = group.dataset.filterGroup;
      if (!Object.hasOwn(selectedFilters, groupName)) return;
      selectedFilters[groupName] = button.dataset.filterValue;
      group.querySelectorAll('[data-filter-value]').forEach((option) => {
        const selected = option === button;
        option.classList.toggle('is-selected', selected);
        option.setAttribute('aria-pressed', String(selected));
      });
      updateCourses(true);
    });
  });
  updateCourses(false);

  document.querySelectorAll('[data-course-select]').forEach((link) => {
    link.addEventListener('click', () => {
      const classSelect = document.getElementById('inquiryClass');
      if (!classSelect) return;
      const targetClass = link.dataset.courseSelect;
      const matchingOption = Array.from(classSelect.options).find((option) => option.value === targetClass);
      if (matchingOption) classSelect.value = matchingOption.value;
    });
  });

  /* Contact click events carry placement only, never form values. */
  document.querySelectorAll('[data-track="whatsapp"]').forEach((link) => {
    link.addEventListener('click', () => trackEvent('whatsapp_click', { cta_location: link.dataset.location || 'site' }));
  });
  document.querySelectorAll('[data-track="call"]').forEach((link) => {
    link.addEventListener('click', () => trackEvent('call_click', { cta_location: link.dataset.location || 'site' }));
  });

  /* DPDP inquiry goes directly to WhatsApp; no inquiry details enter browser storage. */
  const inquiryForm = document.getElementById('demoInquiryForm');
  const formStatus = document.getElementById('formStatus');
  if (inquiryForm && formStatus) {
    inquiryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      formStatus.className = 'form-status';
      formStatus.textContent = '';

      const name = document.getElementById('parentName').value.trim();
      const studentClass = document.getElementById('inquiryClass').value;
      const boardMedium = document.getElementById('inquiryBoardMedium').value;
      const preferredTiming = document.getElementById('inquiryTiming').value;
      const hasConsent = document.getElementById('dpdpConsent').checked;

      if (name.length < 2) {
        formStatus.textContent = 'Please enter a name with at least 2 characters.';
        formStatus.classList.add('is-error');
        document.getElementById('parentName').focus();
        return;
      }
      if (!hasConsent) {
        formStatus.textContent = 'Please give consent before continuing to WhatsApp.';
        formStatus.classList.add('is-error');
        document.getElementById('dpdpConsent').focus();
        return;
      }

      const message = [
        'Hello H.K. Tuition, I would like to book a free demo class.',
        `Name: ${name}`,
        `Standard: ${studentClass}`,
        `Board & Medium: ${boardMedium}`,
        `Preferred timing: ${preferredTiming}`
      ].join('\n');
      const whatsappUrl = buildWhatsAppUrl(message);
      trackEvent('demo_form_submit', {
        student_class: studentClass,
        board_medium: boardMedium,
        preferred_timing: preferredTiming
      });

      const newTab = window.open(whatsappUrl, '_blank');
      if (newTab) {
        newTab.opener = null;
        formStatus.textContent = 'WhatsApp opened with your demo request. You can review it before sending.';
        formStatus.classList.add('is-success');
        inquiryForm.reset();
      } else {
        formStatus.textContent = 'Your browser blocked the new tab. ';
        formStatus.classList.add('is-error');
        const fallbackLink = document.createElement('a');
        fallbackLink.href = whatsappUrl;
        fallbackLink.target = '_blank';
        fallbackLink.rel = 'noopener noreferrer';
        fallbackLink.textContent = 'Tap here to open WhatsApp with your demo request.';
        formStatus.appendChild(fallbackLink);
      }
    });
  }

  /* Keyboard accessible photo lightbox. */
  const lightbox = document.getElementById('photoLightbox');
  const lightboxImage = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrevious = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const galleryTiles = Array.from(document.querySelectorAll('.gallery-tile'));
  const galleryToggle = document.getElementById('galleryToggle');
  const galleryPreviewCount = Math.min(7, Math.max(0, galleryTiles.length - 1));
  const galleryExtras = galleryTiles.filter((tile, index) => {
    if (index >= galleryPreviewCount) tile.dataset.galleryExtra = '';
    return index >= galleryPreviewCount;
  });
  let galleryExpanded = false;
  let currentGalleryIndex = -1;
  let lastGalleryTile = null;
  let swipeStartX = null;

  function setGalleryExpanded(expanded) {
    galleryExpanded = expanded;
    galleryExtras.forEach((tile) => { tile.hidden = !expanded; });
    if (galleryToggle) {
      galleryToggle.hidden = galleryExtras.length === 0;
      galleryToggle.setAttribute('aria-expanded', String(expanded));
      galleryToggle.textContent = expanded ? 'Show fewer photos' : `View all ${galleryTiles.length} photos`;
    }
  }

  setGalleryExpanded(false);
  galleryToggle?.addEventListener('click', () => setGalleryExpanded(!galleryExpanded));

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    if (lastGalleryTile) lastGalleryTile.focus();
  }

  function showLightboxPhoto(index) {
    if (!galleryTiles.length || !lightbox || !lightboxImage) return;
    currentGalleryIndex = (index + galleryTiles.length) % galleryTiles.length;
    const tile = galleryTiles[currentGalleryIndex];
    const image = tile.querySelector('img');
    const caption = tile.querySelector('figcaption');
    if (!image) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxImage.width = image.naturalWidth || 900;
    lightboxImage.height = image.naturalHeight || 675;
    if (lightboxCaption) lightboxCaption.textContent = caption ? caption.textContent : image.alt;
    if (lightboxCounter) lightboxCounter.textContent = `Photo ${currentGalleryIndex + 1} of ${galleryTiles.length}`;
  }

  function openLightbox(tile) {
    const index = galleryTiles.indexOf(tile);
    if (index < 0 || !lightbox) return;
    if (tile.hidden) setGalleryExpanded(true);
    lastGalleryTile = tile;
    showLightboxPhoto(index);
    lightbox.hidden = false;
    if (lightboxClose) lightboxClose.focus();
  }

  galleryTiles.forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile));
    tile.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openLightbox(tile);
      }
    });
  });
  if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxPrevious?.addEventListener('click', () => showLightboxPhoto(currentGalleryIndex - 1));
    lightboxNext?.addEventListener('click', () => showLightboxPhoto(currentGalleryIndex + 1));
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (event) => {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') {
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        showLightboxPhoto(currentGalleryIndex - 1);
      } else if (event.key === 'ArrowRight') {
        showLightboxPhoto(currentGalleryIndex + 1);
      } else if (event.key === 'Tab') {
        const focusable = [lightboxClose, lightboxPrevious, lightboxNext].filter(Boolean);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    lightboxImage?.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') swipeStartX = event.clientX;
    }, { passive: true });
    lightboxImage?.addEventListener('pointerup', (event) => {
      if (swipeStartX === null) return;
      const distance = event.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(distance) < 44) return;
      showLightboxPhoto(currentGalleryIndex + (distance < 0 ? 1 : -1));
    }, { passive: true });
    lightboxImage?.addEventListener('pointercancel', () => { swipeStartX = null; }, { passive: true });
  }

  /* Pause ambient motion outside the viewport and fall back on reduced/slow devices. */
  const watchedElements = Array.from(document.querySelectorAll('.hero-visual, .reveal'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-in-view', entry.isIntersecting);
      });
    }, { threshold: 0.08, rootMargin: '80px 0px' });
    watchedElements.forEach((element) => observer.observe(element));
  } else {
    watchedElements.forEach((element) => element.classList.add('is-in-view'));
  }

  /* Load pinned GSAP only when motion is useful and the connection allows it. */
  function loadScript(source) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = source;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  if (motionAvailable && 'IntersectionObserver' in window) {
    loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js')
      .then(() => loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js'))
      .then(() => {
        if (!window.gsap || !window.ScrollTrigger) return;
        window.gsap.registerPlugin(window.ScrollTrigger);
        document.querySelectorAll('.reveal').forEach((element) => {
          window.gsap.fromTo(element, { y: 16, opacity: 0.72 }, {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 92%', once: true }
          });
        });
      })
      .catch(() => {
        // CSS and semantic content remain fully available if the animation CDN is unavailable.
      });
  }

  const pointerTiltAllowed = motionAvailable && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches;
  if (pointerTiltAllowed) {
    document.querySelectorAll('[data-tilt-card]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (!card.classList.contains('is-in-view')) return;
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        card.classList.add('is-tilting');
        if (card.classList.contains('hero-visual')) {
          card.style.setProperty('--portrait-tilt', `${(x * 7).toFixed(2)}deg`);
          card.style.setProperty('--portrait-lift', `${(y * -5).toFixed(2)}deg`);
        } else {
          card.style.setProperty('--tilt-y', `${(x * 3.3).toFixed(2)}deg`);
          card.style.setProperty('--tilt-x', `${(y * -3.3).toFixed(2)}deg`);
        }
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.removeProperty('--portrait-tilt');
        card.style.removeProperty('--portrait-lift');
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      });
    });
  }
})();
