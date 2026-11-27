(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const menuToggle = document.querySelector('.menu-toggle');
  const siteNav = document.querySelector('#site-navigation');
  const mobileQuery = window.matchMedia('(max-width: 760px)');

  const closeMenu = (restoreFocus = false) => {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    siteNav.classList.remove('is-open');
    document.body.classList.remove('menu-open');
    if (restoreFocus) menuToggle.focus();
  };

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeMenu();
        return;
      }

      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Close navigation');
      siteNav.classList.add('is-open');
      document.body.classList.add('menu-open');
      const firstLink = siteNav.querySelector('a');
      if (mobileQuery.matches && firstLink) firstLink.focus();
    });

    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => closeMenu());
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu(true);
      }
    });

    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', (event) => {
        if (!event.matches) closeMenu();
      });
    } else if (typeof mobileQuery.addListener === 'function') {
      mobileQuery.addListener((event) => {
        if (!event.matches) closeMenu();
      });
    }

    document.addEventListener('click', (event) => {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (siteNav.contains(event.target) || menuToggle.contains(event.target)) return;
      closeMenu();
    });
  }

  const carousel = document.querySelector('[data-portrait-carousel]');
  if (carousel) {
    const stage = carousel.querySelector('[data-portrait-stage]');
    const image = carousel.querySelector('[data-portrait-image]');
    const indexLabel = carousel.querySelector('[data-portrait-index]');
    const counter = carousel.querySelector('[data-portrait-counter]');
    const previous = carousel.querySelector('[data-portrait-prev]');
    const next = carousel.querySelector('[data-portrait-next]');
    const dialog = carousel.querySelector('[data-portrait-dialog]');
    const dialogImage = carousel.querySelector('[data-portrait-dialog-image]');
    const closeDialog = carousel.querySelector('[data-portrait-close]');

    const slides = [
      { src: carousel.dataset.primarySrc, alt: carousel.dataset.primaryAlt || 'Portrait' },
      { src: carousel.dataset.secondarySrc, alt: carousel.dataset.secondaryAlt || 'Second portrait' },
    ].filter((slide) => Boolean(slide.src));

    let activeIndex = 0;

    const updatePortrait = (nextIndex) => {
      if (!slides.length || !image) return;
      activeIndex = (nextIndex + slides.length) % slides.length;
      const slide = slides[activeIndex];
      image.classList.add('is-changing');

      const preloaded = new Image();
      preloaded.onload = () => {
        image.src = slide.src;
        image.alt = slide.alt;
        image.classList.remove('is-changing');
        if (dialogImage) {
          dialogImage.src = slide.src;
          dialogImage.alt = slide.alt;
        }
      };
      preloaded.onerror = () => image.classList.remove('is-changing');
      preloaded.src = slide.src;

      if (indexLabel) indexLabel.textContent = String(activeIndex + 1).padStart(2, '0');
      if (counter) counter.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      if (previous) previous.disabled = slides.length < 2;
      if (next) next.disabled = slides.length < 2;
    };

    if (previous) previous.addEventListener('click', () => updatePortrait(activeIndex - 1));
    if (next) next.addEventListener('click', () => updatePortrait(activeIndex + 1));

    if (stage && dialog && typeof dialog.showModal === 'function') {
      stage.addEventListener('click', () => {
        if (dialogImage && slides[activeIndex]) {
          dialogImage.src = slides[activeIndex].src;
          dialogImage.alt = slides[activeIndex].alt;
        }
        dialog.showModal();
        if (closeDialog) closeDialog.focus();
      });

      if (closeDialog) closeDialog.addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', () => stage.focus());
    } else if (stage) {
      stage.addEventListener('click', () => {
        const slide = slides[activeIndex];
        if (slide) window.open(slide.src, '_blank', 'noopener,noreferrer');
      });
    }

    if (slides.length < 2) {
      if (previous) previous.disabled = true;
      if (next) next.disabled = true;
    }
  }

  const homeSections = document.querySelectorAll('main section[id]');
  const homeNavLinks = document.querySelectorAll('.site-nav a[href*="#"]');
  if ('IntersectionObserver' in window && homeSections.length && homeNavLinks.length) {
    const linkById = new Map();
    homeNavLinks.forEach((link) => {
      const id = new URL(link.href, window.location.href).hash.slice(1);
      if (id) linkById.set(id, link);
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        homeNavLinks.forEach((link) => link.removeAttribute('aria-current'));
        const activeLink = linkById.get(entry.target.id);
        if (activeLink) activeLink.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-28% 0px -62% 0px', threshold: 0 });

    homeSections.forEach((section) => observer.observe(section));
  }

  // One-time first-viewport fade. Native wheel, trackpad, touch and keyboard scrolling remain untouched.
  const firstViewportDistance = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
  let firstScrollFadeComplete = prefersReducedMotion.matches || firstViewportDistance <= 0;
  let fadeFrame = 0;

  const updateFirstScrollFade = () => {
    fadeFrame = 0;
    if (firstScrollFadeComplete) return;

    const currentScroll = Math.max(0, window.scrollY || window.pageYOffset || 0);
    if (currentScroll <= 0) {
      document.body.style.setProperty('--first-scroll-opacity', '1');
      return;
    }

    if (currentScroll >= firstViewportDistance) {
      firstScrollFadeComplete = true;
      document.body.classList.remove('is-first-scroll-fading');
      document.body.style.removeProperty('--first-scroll-opacity');

      window.removeEventListener('scroll', onVerticalScroll);

      return;
    }

    document.body.classList.add('is-first-scroll-fading');
    const progress = Math.min(1, currentScroll / firstViewportDistance);
    // Smooth easing: subtle beginning and gradual fade.
    const easedProgress = progress * progress * (3 - 2 * progress);
    const opacity = 1 - (0.24 * easedProgress);
    document.body.style.setProperty('--first-scroll-opacity', opacity.toFixed(3));
  };

  const onVerticalScroll = () => {
    if (firstScrollFadeComplete || fadeFrame) return;
    fadeFrame = window.requestAnimationFrame(updateFirstScrollFade);
  };

  if (!firstScrollFadeComplete) {
    window.addEventListener('scroll', onVerticalScroll, { passive: true });
    if (window.scrollY > 0) updateFirstScrollFade();
  }

  // A delayed, reversible fade while the certificate rail is moving in either direction.
  const certificateRail = document.getElementById('certificate-rail');
  let certificateStartTimer = 0;
  let certificateIdleTimer = 0;
  let certificateScrollPending = false;

  const clearCertificateFade = () => {
    window.clearTimeout(certificateStartTimer);
    window.clearTimeout(certificateIdleTimer);
    certificateScrollPending = false;
    if (certificateRail) certificateRail.classList.remove('is-horizontal-scrolling');
  };

  if (certificateRail && !prefersReducedMotion.matches) {
    certificateRail.addEventListener('scroll', () => {
      if (!certificateScrollPending) {
        certificateScrollPending = true;
        certificateStartTimer = window.setTimeout(() => {
          certificateRail.classList.add('is-horizontal-scrolling');
        }, 90);
      }

      window.clearTimeout(certificateIdleTimer);
      certificateIdleTimer = window.setTimeout(() => {
        certificateScrollPending = false;
        window.clearTimeout(certificateStartTimer);
        certificateRail.classList.remove('is-horizontal-scrolling');
      }, 180);
    }, { passive: true });
  }

  const handleMotionPreferenceChange = (event) => {
    if (!event.matches) return;
    firstScrollFadeComplete = true;
    window.removeEventListener('scroll', onVerticalScroll);
    document.body.classList.remove('is-first-scroll-fading');
    document.body.style.removeProperty('--first-scroll-opacity');
    clearCertificateFade();
  };

  if (typeof prefersReducedMotion.addEventListener === 'function') {
    prefersReducedMotion.addEventListener('change', handleMotionPreferenceChange);
  } else if (typeof prefersReducedMotion.addListener === 'function') {
    prefersReducedMotion.addListener(handleMotionPreferenceChange);
  }

  /* Explicit Back to Top behaviour */
  const backToTopLink = document.querySelector(".back-top");

  if (backToTopLink) {
    backToTopLink.addEventListener("click", (event) => {
      const destination = new URL(backToTopLink.href, window.location.href);

      // Let Django navigate normally from project detail pages.
      if (
        destination.origin !== window.location.origin ||
        destination.pathname !== window.location.pathname ||
        destination.hash !== "#top"
      ) {
        return;
      }

      // Replace the default anchor scrolling.
      event.preventDefault();

      // Keep the URL consistent.
      window.history.replaceState(
        window.history.state,
        "",
        destination.pathname + destination.search + "#top",
      );

      // Explicitly return to the document's actual top.
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
  }
})();
