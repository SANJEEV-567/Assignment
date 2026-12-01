document.addEventListener('DOMContentLoaded', function () {
  var state = StudyFlow.loadState();
  var selectedLevel = state.user.academicLevel || 'College / Uni';

  var form = document.getElementById('signup-form');
  var nameInput = document.getElementById('signup-name');
  var emailInput = document.getElementById('signup-email');
  var passInput = document.getElementById('signup-passcode');
  var consentInput = document.getElementById('signup-consent');
  var errorBox = document.getElementById('signup-error');
  var meter = document.getElementById('passcode-meter');
  var strengthText = document.getElementById('passcode-strength-text');
  var toggleBtn = document.getElementById('toggle-signup-pass');
  var levelButtons = document.querySelectorAll('.level-card');

  levelButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectedLevel = btn.getAttribute('data-level');
      levelButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('level-card--active', active);
        b.setAttribute('aria-checked', active ? 'true' : 'false');
      });
    });
  });

  toggleBtn.addEventListener('click', function () {
    var showing = passInput.type === 'text';
    passInput.type = showing ? 'password' : 'text';
    toggleBtn.setAttribute('aria-pressed', showing ? 'false' : 'true');
    toggleBtn.setAttribute('aria-label', showing ? 'Show demo passcode' : 'Hide demo passcode');
  });

  passInput.addEventListener('input', function () {
    var val = passInput.value;
    var score = 0;
    if (val.length >= 6) score++;
    if (val.length >= 8) score++;
    if (/[0-9!@#$%^&*]/.test(val)) score++;
    meter.value = score;
    meter.classList.toggle('progress-meter--success', score >= 2);
    if (!val) {
      strengthText.textContent = 'At least 6 characters';
    } else if (score <= 1) {
      strengthText.textContent = 'Keep typing (6+ chars)';
    } else if (score === 2) {
      strengthText.textContent = 'Good balance';
    } else {
      strengthText.textContent = 'Strong demo passcode';
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameInput.value.trim();
    var email = emailInput.value.trim();
    var pass = passInput.value;

    if (!name) {
      showError('Please enter your name for the local demo profile.');
      nameInput.focus();
      return;
    }
    if (!email || email.indexOf('@') === -1) {
      showError('Please enter a valid demo email address.');
      emailInput.focus();
      return;
    }
    if (pass.length < 6) {
      showError('Please enter a demo passcode of at least 6 characters.');
      passInput.focus();
      return;
    }
    if (!consentInput.checked) {
      showError('Please confirm that you understand this is a local browser demo.');
      consentInput.focus();
      return;
    }

    errorBox.classList.add('hidden');
    state.user = {
      name: name,
      email: email,
      academicLevel: selectedLevel,
      loggedIn: true,
      rememberMe: true
    };
    StudyFlow.saveState(state);
    window.location.href = '../setup-plan/index.html';
  });

  document.getElementById('btn-demo-profile').addEventListener('click', function () {
    var fresh = StudyFlow.resetDemoData();
    fresh.user.loggedIn = true;
    StudyFlow.saveState(fresh);
    window.location.href = '../setup-plan/index.html';
  });

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
  }
});
