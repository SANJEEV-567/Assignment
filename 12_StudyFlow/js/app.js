/**
 * StudyFlow Main Application Entry & Auth/Welcome Controllers
 */
(function () {
  const S = window.StudyFlowStorage;
  const N = window.StudyFlowNav;

  function initWelcomePage() {
    const createBtn = document.getElementById('welcome-create-btn');
    const sampleBtn = document.getElementById('welcome-sample-btn');
    const resetBtn = document.getElementById('welcome-reset-btn');

    if (createBtn) {
      createBtn.addEventListener('click', function (e) {
        e.preventDefault();
        S.startFreshPlan();
        window.location.href = 'setup.html';
      });
    }

    if (sampleBtn) {
      sampleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        S.resetToSample();
        window.location.href = 'planner.html';
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        N.openResetModal();
      });
    }
  }

  function bindPasswordToggle(inputId, btnId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!input || !btn) return;
    btn.addEventListener('click', function () {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      btn.textContent = showing ? 'Show' : 'Hide';
    });
  }

  function initSignupPage() {
    const data = S.load();
    let level = 'College / Uni';

    const form = document.getElementById('signup-form');
    const nameInput = document.getElementById('signup-name');
    const emailInput = document.getElementById('signup-email');
    const passInput = document.getElementById('signup-password');
    const termsInput = document.getElementById('signup-terms');
    const errorBox = document.getElementById('signup-error');
    const demoBtn = document.getElementById('signup-demo-btn');

    bindPasswordToggle('signup-password', 'signup-pass-toggle');

    document.querySelectorAll('[data-level]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        level = btn.getAttribute('data-level');
        document.querySelectorAll('[data-level]').forEach(function (other) {
          const active = other === btn;
          other.classList.toggle('is-selected', active);
          other.setAttribute('aria-pressed', String(active));
        });
      });
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        errorBox.textContent = '';

        const name = (nameInput.value || '').trim();
        const email = (emailInput.value || '').trim();
        const pass = passInput.value || '';

        if (!name) {
          errorBox.textContent = 'Please enter your name for the local demo profile.';
          nameInput.focus();
          return;
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          errorBox.textContent = 'Please enter a valid email format (e.g., alex@university.edu).';
          emailInput.focus();
          return;
        }
        if (pass.length < 8 || !(/[0-9!@#$%^&*]/.test(pass))) {
          errorBox.textContent = 'Demo passcode check: enter at least 8 characters with 1 number or symbol (not stored).';
          passInput.focus();
          return;
        }
        if (!termsInput.checked) {
          errorBox.textContent = 'Please check the demo agreement box to continue.';
          termsInput.focus();
          return;
        }

        // Security rule: never store or transmit passwords
        data.meta.user = {
          signedIn: true,
          name: name,
          email: email,
          academicLevel: level,
          isDemoUser: true
        };
        S.save(data);
        window.location.href = 'setup.html';
      });
    }

    if (demoBtn) {
      demoBtn.addEventListener('click', function () {
        S.resetToSample();
        window.location.href = 'planner.html';
      });
    }
  }

  function initLoginPage() {
    const data = S.load();
    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('login-email');
    const passInput = document.getElementById('login-password');
    const errorBox = document.getElementById('login-error');
    const demoBtn = document.getElementById('login-demo-btn');
    const forgotBtn = document.getElementById('login-forgot-btn');
    const forgotNote = document.getElementById('login-forgot-note');

    bindPasswordToggle('login-password', 'login-pass-toggle');

    if (forgotBtn && forgotNote) {
      forgotBtn.addEventListener('click', function () {
        forgotNote.classList.toggle('hidden');
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        errorBox.textContent = '';

        const identifier = (emailInput.value || '').trim();
        const pass = passInput.value || '';

        if (!identifier) {
          errorBox.textContent = 'Please enter a demo student email or username.';
          emailInput.focus();
          return;
        }
        if (pass.length < 4) {
          errorBox.textContent = 'Please enter at least 4 characters for the demo sign-in check (nothing is stored).';
          passInput.focus();
          return;
        }

        // Store only non-sensitive demo profile fields
        const displayName = identifier.indexOf('@') !== -1
          ? identifier.split('@')[0].replace(/[._-]+/g, ' ')
          : identifier;

        data.meta.user = {
          signedIn: true,
          name: displayName.replace(/\b\w/g, function (c) { return c.toUpperCase(); }),
          email: identifier.indexOf('@') !== -1 ? identifier : 'student@demo.local',
          academicLevel: 'College / Uni',
          isDemoUser: true
        };
        S.save(data);
        window.location.href = data.subjects && data.subjects.length ? 'planner.html' : 'setup.html';
      });
    }

    if (demoBtn) {
      demoBtn.addEventListener('click', function () {
        S.resetToSample();
        window.location.href = 'planner.html';
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const pageId = document.body.getAttribute('data-page');
    const pageTitle = document.body.getAttribute('data-title') || 'StudyFlow';
    const backHref = document.body.getAttribute('data-back') || null;
    const isAppShell = document.body.getAttribute('data-shell') === 'app';

    if (isAppShell && N) {
      N.renderAppShell({
        pageId: pageId,
        title: pageTitle,
        backHref: backHref
      });
    }

    switch (pageId) {
      case 'welcome':
        initWelcomePage();
        break;
      case 'signup':
        initSignupPage();
        break;
      case 'login':
        initLoginPage();
        break;
      case 'setup':
        window.StudyFlowPlanner.initSetupPage();
        break;
      case 'subjects':
        window.StudyFlowPlanner.initSubjectsPage();
        break;
      case 'review-plan':
        window.StudyFlowPlanner.initReviewPlanPage();
        break;
      case 'syllabus':
        window.StudyFlowPlanner.initSyllabusPage();
        break;
      case 'planner':
        window.StudyFlowPlanner.initPlannerPage();
        break;
      case 'consistency':
        window.StudyFlowAnalytics.initConsistencyPage();
        break;
      case 'analytics':
        window.StudyFlowAnalytics.initAnalyticsPage();
        break;
      case 'groups':
        window.StudyFlowGroups.initGroupsListPage();
        break;
      case 'group-overview':
        window.StudyFlowGroups.initGroupOverviewPage();
        break;
      case 'group-session':
        window.StudyFlowTimer.initGroupSessionPage();
        break;
      case 'group-progress':
        window.StudyFlowGroups.initGroupProgressPage();
        break;
      case 'group-updates':
        window.StudyFlowGroups.initGroupUpdatesPage();
        break;
      default:
        break;
    }
  });
})();
