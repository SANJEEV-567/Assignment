document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();
  var currentRange = 'week';

  var rangeTabs = document.querySelectorAll('[data-range]');

  function filterLogsByRange(logs) {
    var today = StudyFlow.getTodayISO();
    if (currentRange === 'all') return logs;
    if (currentRange === 'month') {
      var monthPrefix = today.slice(0, 7);
      return logs.filter(function (l) { return (l.date || '').indexOf(monthPrefix) === 0; });
    }
    var weekIsos = StudyFlow.getCurrentWeekDates().map(function (d) { return d.iso; });
    return logs.filter(function (l) { return weekIsos.indexOf(l.date) !== -1; });
  }

  function renderWeeklyChart(weekDates, logs) {
    var goalHours = Number(state.preferences.dailyHours || 2);
    var hoursByDate = {};
    logs.forEach(function (l) {
      hoursByDate[l.date] = (hoursByDate[l.date] || 0) + (l.minutes || 0) / 60;
    });

    var maxVal = Math.max(goalHours * 1.2, 3);
    weekDates.forEach(function (d) {
      if ((hoursByDate[d.iso] || 0) > maxVal) maxVal = hoursByDate[d.iso];
    });

    var svgW = 360;
    var svgH = 160;
    var chartTop = 20;
    var chartBottom = 132;
    var chartHeight = chartBottom - chartTop;
    var goalY = Math.round(chartBottom - (goalHours / maxVal) * chartHeight);

    var bars = weekDates.map(function (d, idx) {
      var hrs = hoursByDate[d.iso] || 0;
      var barH = Math.max(hrs > 0 ? 6 : 2, Math.round((hrs / maxVal) * chartHeight));
      var x = 18 + idx * 48;
      var y = chartBottom - barH;
      var fill = hrs > 0 ? '#4338CA' : '#D1D5DB';
      var valText = hrs > 0 ? hrs.toFixed(1) + 'h' : '';
      return (
        '<g>' +
          (valText ? '<text x="' + (x + 14) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#111827">' + valText + '</text>' : '') +
          '<rect x="' + x + '" y="' + y + '" width="28" height="' + barH + '" rx="6" fill="' + fill + '"></rect>' +
          '<text x="' + (x + 14) + '" y="150" text-anchor="middle" font-size="11" font-weight="600" fill="#4B5563">' + d.dayShort + '</text>' +
        '</g>'
      );
    }).join('');

    document.getElementById('weekly-chart-container').innerHTML =
      '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Bar chart of daily focus hours for this week">' +
        '<line x1="10" y1="' + goalY + '" x2="350" y2="' + goalY + '" stroke="#9CA3AF" stroke-width="1.5" stroke-dasharray="4 4"></line>' +
        '<text x="350" y="' + (goalY - 4) + '" text-anchor="end" font-size="9" fill="#6B7280">' + goalHours.toFixed(1) + 'h goal</text>' +
        bars +
      '</svg>';
  }

  function render() {
    var firstName = (state.user.name || 'Student').split(' ')[0];
    document.getElementById('analytics-greeting').textContent = 'Good momentum, ' + firstName;
    document.getElementById('analytics-data-badge').textContent = state.isSampleData ? 'Sample data' : 'Saved data';
    document.getElementById('analytics-data-source').textContent = state.isSampleData
      ? 'Totals calculated from local sample demo logs'
      : 'Totals calculated from your saved study logs';

    var filteredLogs = filterLogsByRange(state.studyLogs || []);
    var totalMinutes = filteredLogs.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
    var completedTasks = (state.tasks || []).filter(function (t) { return t.status === 'completed'; }).length;

    document.getElementById('metric-focus-hours').textContent = (totalMinutes / 60).toFixed(1) + ' hours';
    document.getElementById('metric-tasks-done').textContent =
      filteredLogs.length + ' focus log' + (filteredLogs.length === 1 ? '' : 's') + ' • ' + completedTasks + ' tasks done';

    var completedChapters = 0;
    (state.subjects || []).forEach(function (subj) {
      (subj.chapters || []).forEach(function (ch) {
        if (ch.status === 'completed') completedChapters++;
      });
    });

    document.getElementById('metric-chapters-done').textContent = completedChapters + ' chapters';
    document.getElementById('metric-subjects-count').textContent =
      'Across ' + state.subjects.length + ' subject' + (state.subjects.length === 1 ? '' : 's');

    var week = StudyFlow.getCurrentWeekDates();
    document.getElementById('chart-week-range').textContent = week[0].label + ' – ' + week[6].label;
    document.getElementById('chart-goal-badge').textContent = 'Goal: ' + Number(state.preferences.dailyHours || 2).toFixed(1) + 'h/day';
    renderWeeklyChart(week, state.studyLogs || []);

    document.getElementById('courses-count-label').textContent =
      state.subjects.length + ' course' + (state.subjects.length === 1 ? '' : 's');

    var listEl = document.getElementById('syllabus-progress-list');
    if (state.subjects.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No subjects yet</p>' +
          '<a href="../add-subjects/index.html" class="btn btn--primary btn--sm">Add subjects</a>' +
        '</div>';
      return;
    }

    listEl.innerHTML = state.subjects.map(function (subj) {
      var chs = subj.chapters || [];
      var done = chs.filter(function (c) { return c.status === 'completed'; }).length;
      var total = chs.length;
      var pct = total ? Math.round((done / total) * 100) : 0;
      var days = Math.max(0, StudyFlow.daysUntil(subj.examDate));

      return (
        '<article class="card course-progress-card">' +
          '<div class="course-progress-top">' +
            '<div>' +
              '<h4 class="section-heading">' + StudyFlow.escapeHtml(subj.name) + '</h4>' +
              '<p class="small-text">' + done + ' of ' + total + ' chapters complete (' + pct + '%)</p>' +
            '</div>' +
            '<span class="badge badge--primary">' + days + ' days left</span>' +
          '</div>' +
          '<progress class="progress-meter progress-meter--success" value="' + done + '" max="' + Math.max(1, total) + '"></progress>' +
          '<div class="course-progress-footer">' +
            '<span>' + (total - done) + ' chapters remaining</span>' +
            '<span>Exam: ' + StudyFlow.formatDateShort(subj.examDate) + '</span>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  rangeTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      currentRange = tab.getAttribute('data-range');
      rangeTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('segmented-tab--active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      render();
    });
  });

  document.getElementById('btn-print-report').addEventListener('click', function () {
    window.print();
  });

  render();
});
