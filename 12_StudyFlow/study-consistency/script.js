document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var week = StudyFlow.getCurrentWeekDates();
  var today = StudyFlow.getTodayISO();
  var studyDays = state.preferences.studyDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  document.getElementById('week-range-text').textContent =
    'Week of ' + week[0].label + ' – ' + week[6].label;

  var todayIndex = week.findIndex(function (d) { return d.iso === today; });
  document.getElementById('day-of-week-badge').textContent =
    'Day ' + (todayIndex >= 0 ? todayIndex + 1 : 1) + ' of 7';

  // Sum minutes logged per day from studyLogs
  var minutesByDate = {};
  (state.studyLogs || []).forEach(function (log) {
    minutesByDate[log.date] = (minutesByDate[log.date] || 0) + (log.minutes || 0);
  });

  var activeDaysCount = 0;
  var totalWeekMinutes = 0;
  var gridEl = document.getElementById('rhythm-grid');

  gridEl.innerHTML = week.map(function (day) {
    var mins = minutesByDate[day.iso] || 0;
    var isStudyDay = studyDays.indexOf(day.dayShort) !== -1;
    var isToday = day.iso === today;
    totalWeekMinutes += mins;

    var circleClass = 'rhythm-circle--plan';
    var symbol = '○';
    var bottomText = 'Plan';

    if (mins > 0) {
      activeDaysCount++;
      circleClass = 'rhythm-circle--done';
      symbol = '✓';
      bottomText = (mins / 60).toFixed(1) + 'h';
    } else if (!isStudyDay) {
      circleClass = 'rhythm-circle--rest';
      symbol = '☕';
      bottomText = 'Rest';
    } else if (day.iso < today) {
      bottomText = 'Flex';
    }

    return (
      '<div class="rhythm-day ' + (isToday ? 'rhythm-day--today' : '') + '">' +
        '<span class="rhythm-day__label">' + day.dayShort + '</span>' +
        '<span class="rhythm-circle ' + circleClass + '" aria-label="' + day.dayShort + ' ' + bottomText + '">' + symbol + '</span>' +
        '<span class="rhythm-day__value">' + bottomText + '</span>' +
      '</div>'
    );
  }).join('');

  document.getElementById('week-days-badge').textContent =
    activeDaysCount + ' of ' + studyDays.length + ' study days';

  var supportEl = document.getElementById('supportive-message');
  if (activeDaysCount === 0) {
    supportEl.textContent = 'Ready whenever you are. Starting with one 25-minute focus block is plenty for today.';
  } else if (activeDaysCount >= studyDays.length) {
    supportEl.textContent = 'You met all your planned study days this week! Remember to take your rest day.';
  } else {
    supportEl.textContent = 'Nice steady progress—' + activeDaysCount + ' study day' + (activeDaysCount === 1 ? '' : 's') +
      ' logged this week. If a day gets busy, you can shift tasks anytime without losing momentum.';
  }

  document.getElementById('routine-target-text').textContent =
    state.preferences.dailyHours + 'h daily goal • ' + state.preferences.focusMinutes + '/' + state.preferences.breakMinutes + ' min cycle';
  document.getElementById('routine-note-text').textContent =
    (totalWeekMinutes / 60).toFixed(1) + ' total hours logged this week across ' +
    (state.isSampleData ? 'saved sample data.' : 'your saved study sessions.');
});
