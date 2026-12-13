/* ==========================================================================
   WanderLux Travel Agency – Shared site behaviour (loaded on every page)
   - Mobile navigation toggle
   - Sticky header state, scroll progress bar, back-to-top, parallax banners
   - Scroll-triggered reveal animations and number counters
   - Home page hero slider (rotating featured destinations)
   - Destinations page filter
   ========================================================================== */
'use strict';

// Tells the CSS that JavaScript is running, so .reveal elements can start hidden
document.documentElement.classList.add('js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Mobile navigation ---------- */
function initNavigation() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;

  const label = toggle.querySelector('.sr-only');

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close menu' : 'Open menu';
    document.body.classList.toggle('nav-open', open);
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  // Close the menu after a link is chosen, on Escape, or when resizing to desktop
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}

/* ---------- Header shadow, progress bar, back-to-top and parallax ---------- */
function initScrollEffects() {
  const header = document.querySelector('.site-header');
  const parallaxImages = prefersReducedMotion ? [] : document.querySelectorAll('[data-parallax]');

  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  const backToTop = document.createElement('button');
  backToTop.type = 'button';
  backToTop.className = 'back-to-top';
  backToTop.setAttribute('aria-label', 'Back to top');
  backToTop.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
  document.body.append(backToTop);

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  });

  let ticking = false;

  const update = () => {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    header?.classList.toggle('is-scrolled', scrollY > 10);
    backToTop.classList.toggle('is-visible', scrollY > 600);
    progressBar.style.transform = `scaleX(${maxScroll > 0 ? scrollY / maxScroll : 0})`;

    // Banner images move slower than the page, creating a parallax depth effect
    if (scrollY < window.innerHeight) {
      parallaxImages.forEach((image) => {
        image.style.transform = `translateY(${scrollY * 0.35}px) scale(1.1)`;
      });
    }
    ticking = false;
  };

  // requestAnimationFrame keeps the scroll handler to one update per frame
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();
}

/* ---------- Reveal-on-scroll animations ---------- */
function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  if (!('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      obs.unobserve(entry.target); // animate once only
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  items.forEach((item) => {
    if (item.dataset.delay) item.style.setProperty('--delay', `${item.dataset.delay}ms`);
    observer.observe(item);
  });
}

/* ---------- Animated number counters (e.g. "24/7") ---------- */
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length || !('IntersectionObserver' in window)) return;

  const animateCounter = (element) => {
    const target = Number(element.dataset.count);
    const suffix = element.dataset.suffix || '';
    if (prefersReducedMotion) {
      element.textContent = `${target}${suffix}`;
      return;
    }

    const duration = 1600;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      element.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.6 });

  counters.forEach((counter) => observer.observe(counter));
}

/* ---------- Hero slider (home page) ---------- */
function initHeroSlider() {
  const slider = document.querySelector('[data-slider]');
  if (!slider) return;

  const slides = Array.from(slider.querySelectorAll('.slide'));
  const dotsContainer = slider.querySelector('.slider-dots');
  const prevButton = slider.querySelector('[data-slider-prev]');
  const nextButton = slider.querySelector('[data-slider-next]');
  const pauseButton = slider.querySelector('[data-slider-pause]');
  const liveRegion = slider.querySelector('.slider-status');
  const INTERVAL = 6000;

  let current = 0;
  let timer = null;
  let userPaused = prefersReducedMotion; // never auto-rotate for reduced-motion users

  const dots = slides.map((slide, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'slider-dot';
    dot.setAttribute('aria-label', `Show slide ${index + 1}: ${slide.dataset.title}`);
    dot.addEventListener('click', () => {
      goTo(index, true);
      restart();
    });
    dotsContainer.append(dot);
    return dot;
  });

  function goTo(index, announce = false) {
    current = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {
      const isActive = i === current;
      slide.classList.toggle('is-active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
      slide.inert = !isActive; // links in hidden slides cannot receive focus
      dots[i].setAttribute('aria-current', String(isActive));
    });

    // Only announce changes the visitor asked for, not every automatic rotation
    if (announce) {
      liveRegion.textContent = `Slide ${current + 1} of ${slides.length}: ${slides[current].dataset.title}`;
    }
  }

  function stop() {
    window.clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    if (!userPaused) timer = window.setInterval(() => goTo(current + 1), INTERVAL);
  }

  function restart() {
    if (timer) start();
  }

  function updatePauseButton() {
    pauseButton.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    pauseButton.innerHTML = `<i class="fa-solid ${userPaused ? 'fa-play' : 'fa-pause'}" aria-hidden="true"></i>`;
  }

  prevButton.addEventListener('click', () => { goTo(current - 1, true); restart(); });
  nextButton.addEventListener('click', () => { goTo(current + 1, true); restart(); });

  pauseButton.addEventListener('click', () => {
    userPaused = !userPaused;
    updatePauseButton();
    userPaused ? stop() : start();
  });

  // Pause while the visitor is hovering over or interacting with the slider
  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', start);
  slider.addEventListener('focusin', stop);
  slider.addEventListener('focusout', (event) => {
    if (!slider.contains(event.relatedTarget)) start();
  });

  slider.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') goTo(current - 1, true);
    if (event.key === 'ArrowRight') goTo(current + 1, true);
  });

  // Basic swipe support for touch screens
  let touchStartX = 0;
  slider.addEventListener('touchstart', (event) => {
    touchStartX = event.changedTouches[0].clientX;
  }, { passive: true });
  slider.addEventListener('touchend', (event) => {
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 50) {
      goTo(distance < 0 ? current + 1 : current - 1, true);
      restart();
    }
  });

  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : start();
  });

  updatePauseButton();
  goTo(0);
  start();
}

/* ---------- Destination filter (destinations page) ---------- */
function initDestinationFilter() {
  const filterBar = document.querySelector('[data-filter-bar]');
  if (!filterBar) return;

  const buttons = filterBar.querySelectorAll('[data-filter]');
  const cards = document.querySelectorAll('[data-category]');
  const countText = document.querySelector('[data-filter-count]');

  filterBar.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;

    const filter = button.dataset.filter;
    let shown = 0;

    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn === button)));

    cards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category.split(' ').includes(filter);
      card.hidden = !matches;
      if (matches) {
        shown += 1;
        // Restart the pop-in animation on every filter change
        card.classList.remove('is-filtered-in');
        void card.offsetWidth;
        card.classList.add('is-filtered-in');
      }
    });

    countText.textContent = `Showing ${shown} destination${shown === 1 ? '' : 's'}`;
  });
}

/* ---------- Footer year ---------- */
function setCurrentYear() {
  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
}

initNavigation();
initScrollEffects();
initScrollReveal();
initCounters();
initHeroSlider();
initDestinationFilter();
setCurrentYear();
