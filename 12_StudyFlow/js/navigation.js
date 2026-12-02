/**
 * StudyFlow Navigation, Responsive Chrome, Sample Banner, Toasts & Reset Modal
 */
(function () {
  const STUDY_NAV = [
    { id: 'syllabus', label: 'Syllabus', href: 'syllabus.html', icon: 'book' },
    { id: 'planner', label: 'Planner', href: 'planner.html', icon: 'calendar' },
    { id: 'group-session', label: 'Focus Timer', shortLabel: 'Focus', href: 'group-session.html', icon: 'timer' },
    { id: 'consistency', label: 'Consistency', href: 'consistency.html', icon: 'flame' },
    { id: 'analytics', label: 'Analytics', href: 'analytics.html', icon: 'chart' }
  ];

  const GROUP_NAV = [
    { id: 'groups', label: 'Study Groups', shortLabel: 'Groups', href: 'groups.html', icon: 'users' },
    { id: 'group-overview', label: 'Group Overview', shortLabel: 'Overview', href: 'group-overview.html', icon: 'compass' },
    { id: 'group-session', label: 'Group Session', shortLabel: 'Session', href: 'group-session.html', icon: 'timer' },
    { id: 'group-progress', label: 'Group Progress', shortLabel: 'Progress', href: 'group-progress.html', icon: 'chart' },
    { id: 'group-updates', label: 'Messages & Updates', shortLabel: 'Updates', href: 'group-updates.html', icon: 'message' }
  ];

  const SETUP_NAV = [
    { id: 'setup', label: 'Plan Setup', href: 'setup.html', icon: 'sliders' },
    { id: 'subjects', label: 'Subjects', href: 'subjects.html', icon: 'layers' },
    { id: 'review-plan', label: 'Review Plan', href: 'review-plan.html', icon: 'check' }
  ];

  const ICONS = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4-2 6-5.5 6-9a6 6 0 0 0-3-5.2c0 2.2-1.2 3.2-2.5 3.2 0-3-1.5-6.5-4.5-9 0 3.5-2 5.5-2 9a6 6 0 0 0 6 11z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const clean = (name || 'Student').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function showToast(message) {
    let region = document.getElementById('sf-toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'sf-toast-region';
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<span>' + escapeHtml(message) + '</span>';
    region.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3400);
  }

  function openResetModal() {
    let modal = document.getElementById('sf-reset-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'sf-reset-modal';
      modal.className = 'modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'sf-reset-title');
      modal.innerHTML =
        '<div class="modal">' +
          '<h2 id="sf-reset-title">Reset demo data?</h2>' +
          '<p class="text-secondary">This restores the default sample subjects, tasks, focus activity, and local demo groups in your browser. Any custom subjects or completed tasks you added will be replaced.</p>' +
          '<div class="row-wrap mt-3" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn--outline" id="sf-reset-cancel">Cancel</button>' +
            '<button type="button" class="btn btn--primary" id="sf-reset-confirm">Reset demo data</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.querySelector('#sf-reset-cancel').addEventListener('click', function () {
        modal.classList.remove('is-open');
      });
      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.classList.remove('is-open');
      });
      modal.querySelector('#sf-reset-confirm').addEventListener('click', function () {
        window.StudyFlowStorage.resetToSample();
        modal.classList.remove('is-open');
        showToast('Demo data restored to sample plan.');
        setTimeout(function () {
          window.location.reload();
        }, 350);
      });
    }
    modal.classList.add('is-open');
    const confirmBtn = modal.querySelector('#sf-reset-confirm');
    if (confirmBtn) confirmBtn.focus();
  }

  function renderNavLinks(items, currentPage) {
    return items
      .map(function (item) {
        const active = item.id === currentPage ? ' is-active' : '';
        const aria = item.id === currentPage ? ' aria-current="page"' : '';
        return (
          '<li><a class="nav-link' +
          active +
          '" href="' +
          item.href +
          '"' +
          aria +
          '>' +
          ICONS[item.icon] +
          '<span>' +
          escapeHtml(item.label) +
          '</span></a></li>'
        );
      })
      .join('');
  }

  function renderAppShell(options) {
    const data = window.StudyFlowStorage.load();
    const user = (data.meta && data.meta.user) || { name: 'Student', signedIn: false };
    const initials = getInitials(user.name);
    const currentPage = options.pageId;
    const pageTitle = options.title || 'StudyFlow';
    const backHref = options.backHref || null;
    const isGroupSection = currentPage.indexOf('group') === 0;

    // 1. Desktop Sidebar
    const sidebar = document.getElementById('app-sidebar');
    if (sidebar) {
      sidebar.innerHTML =
        '<a href="welcome.html" class="brand">' +
          '<img src="../assets/icons/logo.svg" alt="" class="brand__logo">' +
          '<span>StudyFlow</span>' +
        '</a>' +
        '<div>' +
          '<div class="sidebar-section-label">Study Workspace</div>' +
          '<ul class="nav-list">' + renderNavLinks(STUDY_NAV, currentPage) + '</ul>' +
        '</div>' +
        '<div>' +
          '<div class="sidebar-section-label">Study Groups (Demo)</div>' +
          '<ul class="nav-list">' + renderNavLinks(GROUP_NAV, currentPage) + '</ul>' +
        '</div>' +
        '<div>' +
          '<div class="sidebar-section-label">Plan &amp; Setup</div>' +
          '<ul class="nav-list">' + renderNavLinks(SETUP_NAV, currentPage) + '</ul>' +
        '</div>' +
        '<div style="margin-top:auto; padding-top:1rem; border-top:1px solid var(--sf-border);" class="stack">' +
          '<div class="row-between">' +
            '<a href="login.html" class="row-wrap" style="text-decoration:none; color:var(--sf-text);">' +
              '<span class="avatar-badge">' + escapeHtml(initials) + '</span>' +
              '<span><strong class="text-sm" style="display:block;">' + escapeHtml(user.name) + '</strong>' +
              '<span class="text-xs text-muted">' + (user.signedIn ? 'Demo account' : 'Guest mode') + '</span></span>' +
            '</a>' +
          '</div>' +
          '<button type="button" class="btn btn--outline btn--sm btn--block" data-action="reset-demo">' +
            ICONS.reset +
            '<span>Reset demo data</span>' +
          '</button>' +
        '</div>';
    }

    // 2. Tablet Top Bar
    const tabletNav = document.getElementById('tablet-nav');
    if (tabletNav) {
      const combined = STUDY_NAV.concat([
        { id: 'groups', label: 'Groups', href: 'groups.html' },
        { id: 'setup', label: 'Setup', href: 'setup.html' }
      ]);
      tabletNav.innerHTML =
        '<a href="welcome.html" class="brand" style="margin-right:0.5rem;">' +
          '<img src="../assets/icons/logo.svg" alt="" class="brand__logo" style="width:28px;height:28px;">' +
          '<span class="text-sm">StudyFlow</span>' +
        '</a>' +
        combined
          .map(function (item) {
            const active =
              item.id === currentPage || (item.id === 'groups' && isGroupSection)
                ? ' is-active'
                : '';
            return (
              '<a class="tablet-nav__link' +
              active +
              '" href="' +
              item.href +
              '">' +
              escapeHtml(item.shortLabel || item.label) +
              '</a>'
            );
          })
          .join('') +
        '<button type="button" class="btn btn--outline btn--sm" style="margin-left:auto;" data-action="reset-demo">Reset demo</button>';
    }

    // 3. Mobile Top Header
    const mobileHeader = document.getElementById('mobile-header');
    if (mobileHeader) {
      const leftBtn = backHref
        ? '<a href="' + backHref + '" class="icon-btn" aria-label="Go back">' + ICONS.back + '</a>'
        : '<button type="button" class="icon-btn" id="mobile-menu-btn" aria-label="Open navigation menu" aria-expanded="false">' + ICONS.menu + '</button>';

      const quickSwitch = isGroupSection
        ? '<a href="planner.html" class="btn btn--soft btn--sm">Planner</a>'
        : '<a href="groups.html" class="btn btn--soft btn--sm">Groups</a>';

      mobileHeader.innerHTML =
        '<div class="mobile-header__left">' +
          leftBtn +
          '<span class="mobile-header__title">' + escapeHtml(pageTitle) + '</span>' +
        '</div>' +
        '<div class="mobile-header__right">' +
          quickSwitch +
          '<a href="login.html" class="avatar-badge" aria-label="Account and demo profile">' + escapeHtml(initials) + '</a>' +
        '</div>';
    }

    // 4. Mobile Slide Drawer
    let drawer = document.getElementById('nav-drawer');
    let backdrop = document.getElementById('nav-drawer-backdrop');
    if (!drawer) {
      backdrop = document.createElement('div');
      backdrop.id = 'nav-drawer-backdrop';
      backdrop.className = 'nav-drawer-backdrop';
      drawer = document.createElement('nav');
      drawer.id = 'nav-drawer';
      drawer.className = 'nav-drawer';
      drawer.setAttribute('aria-label', 'Full site navigation');
      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
    }
    drawer.innerHTML =
      '<div class="row-between">' +
        '<a href="welcome.html" class="brand"><img src="../assets/icons/logo.svg" alt="" class="brand__logo"><span>StudyFlow</span></a>' +
        '<button type="button" class="icon-btn" id="mobile-drawer-close" aria-label="Close navigation menu">&times;</button>' +
      '</div>' +
      '<div><div class="sidebar-section-label">Study Workspace</div><ul class="nav-list">' + renderNavLinks(STUDY_NAV, currentPage) + '</ul></div>' +
      '<div><div class="sidebar-section-label">Study Groups (Demo)</div><ul class="nav-list">' + renderNavLinks(GROUP_NAV, currentPage) + '</ul></div>' +
      '<div><div class="sidebar-section-label">Plan &amp; Account</div><ul class="nav-list">' +
        renderNavLinks(SETUP_NAV, currentPage) +
        '<li><a class="nav-link" href="welcome.html">' + ICONS.book + '<span>Welcome</span></a></li>' +
        '<li><a class="nav-link" href="login.html">' + ICONS.users + '<span>Demo Log in / Sign up</span></a></li>' +
      '</ul></div>' +
      '<button type="button" class="btn btn--outline btn--block" data-action="reset-demo">' + ICONS.reset + '<span>Reset demo data</span></button>';

    const menuBtn = document.getElementById('mobile-menu-btn');
    const closeDrawer = function () {
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    };
    if (menuBtn) {
      menuBtn.addEventListener('click', function () {
        drawer.classList.add('is-open');
        backdrop.classList.add('is-open');
        menuBtn.setAttribute('aria-expanded', 'true');
      });
    }
    drawer.querySelector('#mobile-drawer-close').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    // 5. Mobile Bottom Navigation
    const bottomNav = document.getElementById('bottom-nav');
    if (bottomNav) {
      const bottomItems = isGroupSection ? GROUP_NAV : STUDY_NAV;
      bottomNav.innerHTML = bottomItems
        .map(function (item) {
          const active = item.id === currentPage ? ' is-active' : '';
          const aria = item.id === currentPage ? ' aria-current="page"' : '';
          return (
            '<a class="bottom-nav__item' +
            active +
            '" href="' +
            item.href +
            '"' +
            aria +
            '>' +
            '<span class="bottom-nav__icon">' + ICONS[item.icon] + '</span>' +
            '<span>' + escapeHtml(item.shortLabel || item.label) + '</span>' +
            '</a>'
          );
        })
        .join('');
    }

    // 6. Sample Data Banner
    const sampleSlot = document.getElementById('sample-banner-slot');
    if (sampleSlot) {
      if (data.meta && data.meta.isSampleMode) {
        sampleSlot.innerHTML =
          '<div class="banner banner--info" role="status">' +
            '<div><strong>Sample data active:</strong> You are exploring a pre-filled demo study plan stored locally in this browser.</div>' +
            '<div class="row-wrap">' +
              '<a href="setup.html" class="btn btn--soft btn--sm">Customize plan</a>' +
            '</div>' +
          '</div>';
      } else {
        sampleSlot.innerHTML = '';
      }
    }

    // Bind reset buttons
    document.querySelectorAll('[data-action="reset-demo"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDrawer();
        openResetModal();
      });
    });

    // Global Escape key handler for open modals and mobile drawer
    if (!window._sfEscBound) {
      window._sfEscBound = true;
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          document.querySelectorAll('.modal-backdrop.is-open').forEach(function (m) {
            m.classList.remove('is-open');
          });
          const openDrawer = document.getElementById('nav-drawer');
          const openBackdrop = document.getElementById('nav-drawer-backdrop');
          if (openDrawer) openDrawer.classList.remove('is-open');
          if (openBackdrop) openBackdrop.classList.remove('is-open');
        }
      });
    }
  }

  window.StudyFlowNav = {
    renderAppShell: renderAppShell,
    showToast: showToast,
    openResetModal: openResetModal,
    escapeHtml: escapeHtml,
    getInitials: getInitials
  };
})();
