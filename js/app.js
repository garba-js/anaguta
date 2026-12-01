/**
 * Anaguta Tradomodern - Core Application Logic (js/app.js)
 * Matching the UI/UX behavior from garba-js.github.io/anaguta
 * Handles:
 * - Scrolled Navbar & Mobile Menu Toggle
 * - Scroll Reveal Animations with IntersectionObserver
 * - Project Details Modal Popups
 * - Event Announcement Bar Dismissal
 * - PWA Service Worker Registration, Update Prompt & Offline Toast
 * - Pronunciation Speech Synthesis
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initNavDropdowns();
  initMobileMenu();
  initScrollReveal();
  initProjectModal();
  initEventBanner();
  initServiceWorker();
  initCopyrightYear();
  initLiveCounts();
});

// Global variable to store the waiting service worker instance
let newWorker;

// 1. Scrolled Navbar
// The event announcement bar sits at the top of the page, and the navbar is fixed.
// updateNavOffset() keeps the navbar just under the bar, then lets it slide up to the top
// of the screen as the bar scrolls out of view (or when the bar is dismissed).
function updateNavOffset() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const bar = document.getElementById('eventBar');
  const barHeight = bar && bar.offsetParent !== null ? bar.getBoundingClientRect().height : 0;
  navbar.style.top = Math.max(0, barHeight - window.scrollY) + 'px';
}

function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const onScroll = () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    updateNavOffset();
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', updateNavOffset);
  window.addEventListener('load', updateNavOffset); // web fonts can change the bar height
  onScroll();
}

// 1b. Drop-down menus in the top bar (About, Stories, Culture)
// Mouse: they open on hover (CSS). Touch and keyboard: they open when the button is pressed.
function closeNavDropdowns(except) {
  document.querySelectorAll('.has-dropdown.open').forEach((li) => {
    if (li === except) return;
    li.classList.remove('open');
    const toggle = li.querySelector('.nav-dropdown-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  });
}

// Highlights a drop-down's button when the page you are on is inside it
function syncNavParents() {
  document.querySelectorAll('.has-dropdown').forEach((li) => {
    const toggle = li.querySelector('.nav-dropdown-toggle');
    if (toggle) toggle.classList.toggle('active', !!li.querySelector('.nav-dropdown a.active'));
  });
}
window.closeNavDropdowns = closeNavDropdowns;
window.syncNavParents = syncNavParents;

function initNavDropdowns() {
  const items = document.querySelectorAll('.has-dropdown');
  if (!items.length) return;

  items.forEach((li) => {
    const toggle = li.querySelector('.nav-dropdown-toggle');
    if (!toggle) return;

    toggle.addEventListener('click', () => {
      const willOpen = !li.classList.contains('open');
      closeNavDropdowns(li);
      li.classList.toggle('open', willOpen);
      toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    // Keyboard: Escape closes and returns to the button; tabbing away closes
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeNavDropdowns();
        toggle.focus();
      }
    });
    li.addEventListener('focusout', () => {
      // close only THIS menu, and only if focus really left it
      setTimeout(() => {
        if (!li.contains(document.activeElement) && !li.matches(':hover')) {
          li.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      }, 100);
    });
  });

  // Click outside, or on a menu link, closes any open drop-down
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown') || e.target.closest('.nav-dropdown a')) closeNavDropdowns();
  });

  syncNavParents();
}

// 2. Mobile Menu: a "curtain" that drops from under the top bar.
// It closes by: tapping anywhere outside it, tapping the menu button again, pressing Escape,
// swiping up, choosing a link, or turning the phone wide enough for the desktop menu.
function setMenuTop() {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  document.documentElement.style.setProperty('--menu-top', Math.round(nav.getBoundingClientRect().bottom) + 'px');
}

function openMobile() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (!mobileMenu) return;
  setMenuTop();
  mobileMenu.classList.add('open');
  mobileMenu.setAttribute('aria-hidden', 'false');
  document.body.classList.add('menu-open');
  if (hamburger) {
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'Close menu');
  }
}

function closeMobile() {
  const mobileMenu = document.getElementById('mobileMenu');
  const hamburger = document.getElementById('hamburger');
  if (mobileMenu) {
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
  }
  document.body.classList.remove('menu-open');
  if (hamburger) {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Open menu');
  }
}
window.openMobile = openMobile;
window.closeMobile = closeMobile;

function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (!hamburger || !mobileMenu) return;

  const panel = mobileMenu.querySelector('.mobile-menu-panel') || mobileMenu;
  const isOpen = () => mobileMenu.classList.contains('open');

  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-controls', 'mobileMenu');

  // numbers each link so they can slide in one after another
  mobileMenu.querySelectorAll('.mobile-menu-links a').forEach((a, i) => a.style.setProperty('--i', i));

  hamburger.addEventListener('click', () => {
    if (isOpen()) {
      closeMobile();
    } else {
      openMobile();
      const first = panel.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    }
  });

  // tap anywhere outside the menu (the dimmed area, or the top bar) closes it
  document.addEventListener('click', (e) => {
    if (!isOpen()) return;
    if (e.target.closest('.mobile-menu-panel') || e.target.closest('#hamburger')) return;
    closeMobile();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      closeMobile();
      hamburger.focus();
    }
  });

  // swipe up to close (only when the list is not itself scrolling)
  let startY = null;
  mobileMenu.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  mobileMenu.addEventListener('touchend', (e) => {
    if (startY === null) return;
    const dy = startY - e.changedTouches[0].clientY;
    startY = null;
    const scrollable = panel.scrollHeight > panel.clientHeight + 2;
    if (dy > 70 && !scrollable) closeMobile();
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!isOpen()) return;
    if (window.innerWidth >= 960) closeMobile();
    else setMenuTop();
  });
}


// 3. Scroll Reveal with IntersectionObserver
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              entry.target.classList.add('visible');
            }, (i % 6) * 60);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    );

    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }
}

// 4. Project Modal Handler
function initProjectModal() {
  const modal = document.getElementById('projectModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalYear = document.getElementById('modalYear');
  const modalImage = document.getElementById('modalImage');
  const modalDescription = document.getElementById('modalDescription');
  const closeModal = document.getElementById('closeModal');
  const openButtons = document.querySelectorAll('.open-modal');

  if (!modal) return;

  openButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (modalTitle) modalTitle.textContent = button.dataset.title || 'Project Details';
      if (modalYear) modalYear.textContent = button.dataset.year || 'Initiative · 2026';
      if (modalImage && button.dataset.image) modalImage.src = button.dataset.image;
      if (modalDescription) modalDescription.textContent = button.dataset.description || '';
      modal.classList.add('active');
    });
  });

  if (closeModal) {
    closeModal.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      modal.classList.remove('active');
    }
  });
}

// 5. Dismissable Event Banner
function initEventBanner() {
  const eventBar = document.getElementById('eventBar');
  const closeBtn = document.getElementById('closeEventBar');

  if (!eventBar) return;

  if (sessionStorage.getItem('anaguta_event_dismissed') === 'true') {
    eventBar.style.display = 'none';
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      eventBar.style.display = 'none';
      sessionStorage.setItem('anaguta_event_dismissed', 'true');
      updateNavOffset();
    });
  }

  updateNavOffset();
}

// 6. Service Worker, Update Detection & Offline Status
function initServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      // Automatically detect if we are on GitHub Pages or Localhost
      const swUrl = window.location.pathname.startsWith('/anaguta') 
        ? '/anaguta/sw.js' 
        : './sw.js';

      navigator.serviceWorker.register(swUrl)
        .then((reg) => {
          console.log('Service Worker registered successfully:', reg.scope);

          // Check if a new service worker is already waiting
          if (reg.waiting) {
            newWorker = reg.waiting;
            showUpdatePopup();
          }

          // Listen for new updates installed in the background
          reg.addEventListener('updatefound', () => {
            newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  showUpdatePopup();
                }
              });
            }
          });
        })
        .catch((err) => console.error('Service Worker registration failed:', err));
    });

// Only reload on updates, not on the very first install
const hadController = !!navigator.serviceWorker.controller;
let refreshing = false;
navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (!hadController || refreshing) return;
  refreshing = true;
  window.location.reload();
});
  }

  // Offline / Online Toast logic
  const toast = document.getElementById('pwaToast');
  function updateOnlineStatus() {
    if (toast) {
      if (!navigator.onLine) {
        toast.classList.add('show');
      } else {
        toast.classList.remove('show');
      }
    }
  }

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
}

// Helper: Show the update popup banner
function showUpdatePopup() {
  const updateBanner = document.getElementById('pwaUpdateBanner');
  if (updateBanner) {
    updateBanner.classList.add('show');
  }
}

// Global function to trigger update on button click
window.applyPwaUpdate = function () {
  if (newWorker) {
    newWorker.postMessage({ type: 'SKIP_WAITING' });
  }
};

// 6b. Live counts: any element like <div data-count="projects"> shows the real number of projects
// (or "articles") taken from js/articles-pages.js, which the page builder rewrites on every update.
function initLiveCounts() {
  const stats = window.AnagutaStats;
  if (!stats) return;
  document.querySelectorAll('[data-count]').forEach((el) => {
    const n = stats[el.dataset.count];
    if (typeof n === 'number') el.textContent = n + (el.dataset.suffix || '');
  });
}

// 7. Dynamic Copyright Year
function initCopyrightYear() {
  const yr = document.getElementById('yr');
  if (yr) {
    yr.textContent = new Date().getFullYear();
  }
}

// 8. Global Speech Synthesis Helper
window.playWord = function (word, phonetic) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.rate = 0.85;
    utter.pitch = 1.0;
    utter.lang = 'en-NG';
    window.speechSynthesis.speak(utter);
  }
};