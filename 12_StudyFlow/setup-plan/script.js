document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var selectedDays = (state.preferences.studyDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).slice();
  var selectedHours = Number(state.preferences.dailyHours || 2);
  var focusMinutes = Number(state.preferences.focusMinutes || 25);
  var breakMinutes = Number(state.preferences.breakMinutes || 5);

  var dayButtons = document.querySelectorAll('.day-pill');
  var hourButtons = document.querySelectorAll('.choice-card');
  var cycleButtons = document.querySelectorAll('.cycle-card');
  var errorBox = document.getElementById('setup-error');
  var daysCountText = document.getElementById('days-count-text');
  var hoursHelper = document.getElementById('hours-helper');

  function render() {
    dayButtons.forEach(function (btn) {
      var day = btn.getAttribute('data-day');
      var active = selectedDays.indexOf(day) !== -1;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.querySelectorAll('span')[1].textContent = active ? day : 'Rest';
    });
    daysCountText.textContent = selectedDays.length + ' day' + (selectedDays.length === 1 ? '' : 's') + ' selected';

    hourButtons.forEach(function (btn) {
      var h = Number(btn.getAttribute('data-hours'));
      var active = h === selectedHours;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.querySelector('.choice-indicator').textContent = active ? '✓' : '○';
    });

    cycleButtons.forEach(function (btn) {
      var f = Number(btn.getAttribute('data-focus'));
      var active = f === focusMinutes;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.querySelector('.choice-indicator').textContent = active ? '✓' : '○';
    });

    var sessions = Math.max(1, Math.floor((selectedHours * 60) / (focusMinutes + breakMinutes)));
    hoursHelper.textContent =
      selectedHours.toFixed(1) + ' hours allows about ' + sessions + ' × ' + focusMinutes + '-minute focus session' +
      (sessions === 1 ? '' : 's') + ' with ' + breakMinutes + '-minute breaks.';
  }

  dayButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var day = btn.getAttribute('data-day');
      var idx = selectedDays.indexOf(day);
      if (idx === -1) {
        selectedDays.push(day);
      } else {
        selectedDays.splice(idx, 1);
      }
      errorBox.classList.add('hidden');
      render();
    });
  });

  hourButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectedHours = Number(btn.getAttribute('data-hours'));
      errorBox.classList.add('hidden');
      render();
    });
  });

  cycleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      focusMinutes = Number(btn.getAttribute('data-focus'));
      breakMinutes = Number(btn.getAttribute('data-break'));
      errorBox.classList.add('hidden');
      render();
    });
  });

  document.getElementById('btn-next-subjects').addEventListener('click', function () {
    if (selectedDays.length === 0) {
      errorBox.textContent = 'Please select at least one available study day before continuing.';
      errorBox.classList.remove('hidden');
      errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    state.preferences = {
      studyDays: selectedDays,
      dailyHours: selectedHours,
      focusMinutes: focusMinutes,
      breakMinutes: breakMinutes
    };
    StudyFlow.saveState(state);
    window.location.href = '../add-subjects/index.html';
  });

  render();
});
