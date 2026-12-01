document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  function renderChart(hoursArray) {
    var labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var maxVal = Math.max(3, Math.max.apply(null, hoursArray));
    var svgW = 360;
    var svgH = 150;
    var top = 20;
    var bottom = 122;
    var chartH = bottom - top;

    var bars = labels.map(function (day, i) {
      var val = hoursArray[i] || 0;
      var h = Math.max(val > 0 ? 6 : 2, Math.round((val / maxVal) * chartH));
      var x = 18 + i * 48;
      var y = bottom - h;
      return (
        '<g>' +
          (val > 0 ? '<text x="' + (x + 14) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#111827">' + val.toFixed(1) + 'h</text>' : '') +
          '<rect x="' + x + '" y="' + y + '" width="28" height="' + h + '" rx="6" fill="' + (val > 0 ? '#4338CA' : '#D1D5DB') + '"></rect>' +
          '<text x="' + (x + 14) + '" y="140" text-anchor="middle" font-size="11" font-weight="600" fill="#4B5563">' + day + '</text>' +
        '</g>'
      );
    }).join('');

    document.getElementById('gp-chart-wrap').innerHTML =
      '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Weekly sample group study hours chart">' +
        bars +
      '</svg>';
  }

  function render() {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp || !grp.joined) {
      document.getElementById('progress-main').innerHTML =
        '<div class="empty-state">' +
          '<h2 class="section-heading">No active group</h2>' +
          '<a href="../study-groups/index.html" class="btn btn--primary">Choose a study group</a>' +
        '</div>';
      return;
    }

    document.getElementById('gp-group-name').textContent = grp.name;
    var targetHrs = grp.weeklyTargetHours || 12;

    // Combine demo weekly hours + any local user logs for this group
    var weekly = (grp.demoWeeklyHours || [0, 0, 0, 0, 0, 0, 0]).slice();
    var weekDates = StudyFlow.getCurrentWeekDates();
    (state.studyLogs || []).forEach(function (log) {
      if (log.groupId === grp.id && !log.isSample) {
        var idx = weekDates.findIndex(function (d) { return d.iso === log.date; });
        if (idx !== -1) weekly[idx] += (log.minutes || 0) / 60;
      }
    });

    var totalHrs = weekly.reduce(function (sum, h) { return sum + h; }, 0);
    var pct = Math.min(100, Math.round((totalHrs / Math.max(1, targetHrs)) * 100));

    document.getElementById('gp-target-badge').textContent = targetHrs + 'h Target';
    document.getElementById('gp-hours-text').textContent = totalHrs.toFixed(1) + ' of ' + targetHrs + ' focus hours';
    document.getElementById('gp-pct-badge').textContent = pct + '%';

    var meter = document.getElementById('gp-progress-meter');
    meter.max = Math.max(1, targetHrs);
    meter.value = Math.min(targetHrs, totalHrs);

    document.getElementById('gp-chapters-row').innerHTML = (grp.coveredChapters || []).map(function (c) {
      return '<span class="badge ' + (c.done ? 'badge--success' : 'badge--neutral') + '">' +
        (c.done ? '✓ ' : '⏳ ') + StudyFlow.escapeHtml(c.title) + '</span>';
    }).join('');

    renderChart(weekly);

    var sharing = !!grp.shareFocusBlocks;
    document.getElementById('gp-privacy-label').textContent = sharing
      ? 'Sharing local focus totals with demo group'
      : 'Private by default (not sharing)';
    document.getElementById('btn-gp-privacy').textContent = sharing ? 'Set Private' : 'Turn sharing ON';

    document.getElementById('gp-members-list').innerHTML = grp.members.map(function (m) {
      var rightText = m.isYou && !sharing ? 'Private' : m.contribution;
      return (
        '<div class="reflection-card">' +
          '<div class="reflection-left">' +
            '<span class="avatar-circle ' + (m.isYou ? 'avatar-circle--you' : '') + '">' + StudyFlow.escapeHtml(m.initials) + '</span>' +
            '<div>' +
              '<p class="section-heading">' + StudyFlow.escapeHtml(m.name) + (m.isYou ? ' <span class="badge badge--primary">You</span>' : '') + '</p>' +
              '<p class="small-text">' + m.sessionsAttended + ' group blocks logged</p>' +
            '</div>' +
          '</div>' +
          '<span class="badge badge--neutral">' + StudyFlow.escapeHtml(rightText) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  document.getElementById('btn-gp-privacy').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    grp.shareFocusBlocks = !grp.shareFocusBlocks;
    StudyFlow.saveState(state);
    render();
    StudyFlow.showToast(grp.shareFocusBlocks ? 'Sharing focus totals enabled for this demo group.' : 'Personal progress set to private.');
  });

  render();
});
