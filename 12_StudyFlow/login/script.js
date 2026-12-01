document.addEventListener('DOMContentLoaded', function () {
  var state = StudyFlow.loadState();
  var emailInput = document.getElementById('login-email');
  var passInput = document.getElementById('login-passcode');
  var rememberInput = document.getElementById('login-remember');
  var errorBox = document.getElementById('login-error');
  var infoBox = document.getElementById('login-info');
  var toggleBtn = document.getElementById('toggle-login-pass');

  if (state.user && state.user.email) {
    emailInput.value = state.user.email;
  }

  // Compute actual logged study days this week from localStorage
  var weekDates = StudyFlow.getCurrentWeekDates().map(function (d) { return d.iso; });
  var uniqueDays = {};
  (state.studyLogs || []).forEach(function (log) {
    if (weekDates.indexOf(log.date) !== -1 && log.minutes > 0) {
      uniqueDays[log.date] = true;
    }
  });
  var dayCount = Object.keys(uniqueDays).length;
  document.getElementById('login-days-badge').textContent = dayCount + 'd';
  document.getElementById('login-rhythm-text').textContent =
    dayCount + ' study day' + (dayCount === 1 ? '' : 's') + ' logged in your local sample week.';

  toggleBtn.addEventListener('click', function () {
    var showing = passInput.type === 'text';
    passInput.type = showing ? 'password' : 'text';
    toggleBtn.setAttribute('aria-pressed', showing ? 'false' : 'true');
    toggleBtn.setAttribute('aria-label', showing ? 'Show demo passcode' : 'Hide demo passcode');
  });

  document.getElementById('btn-demo-help').addEventListener('click', function () {
    infoBox.textContent = 'This is an offline browser demo. Enter any email/name (or click "Continue as sample student") to open your saved local plan.';
    infoBox.classList.remove('hidden');
  });

  document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var identifier = emailInput.value.trim();
    if (!identifier) {
      errorBox.textContent = 'Please enter a demo email or student name.';
      errorBox.classList.remove('hidden');
      emailInput.focus();
      return;
    }
    errorBox.classList.add('hidden');
    if (identifier.indexOf('@') !== -1) {
      state.user.email = identifier;
      if (!state.user.name) state.user.name = identifier.split('@')[0];
    } else {
      state.user.name = identifier;
    }
    state.user.loggedIn = true;
    state.user.rememberMe = rememberInput.checked;
    StudyFlow.saveState(state);
    window.location.href = '../study-planner/index.html';
  });

  document.getElementById('btn-sample-signin').addEventListener('click', function () {
    state.user.loggedIn = true;
    StudyFlow.saveState(state);
    window.location.href = '../study-planner/index.html';
  });
});
