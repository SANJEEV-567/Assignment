document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  function renderPlan() {
    var today = StudyFlow.getTodayISO();
    var upcomingTasks = (state.tasks || []).filter(function (t) {
      return t.status !== 'completed' && t.date >= today;
    }).sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });

    if (upcomingTasks.length === 0 && state.subjects.length > 0) {
      upcomingTasks = StudyFlow.generateSchedule(state).filter(function (t) {
        return t.status !== 'completed' && t.date >= today;
      });
    }

    var totalMinutes = upcomingTasks.reduce(function (sum, t) {
      return sum + (t.durationMinutes || 50);
    }, 0);
    var hoursText = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '');
    document.getElementById('review-total-time').textContent =
      hoursText + ' hours planned across ' + state.subjects.length + ' subject' + (state.subjects.length === 1 ? '' : 's');

    // Priority insight based on nearest exam + difficulty
    if (state.subjects.length > 0) {
      var topSubject = state.subjects.slice().sort(function (a, b) {
        var scoreA = (a.difficulty || 3) * 10 + Math.max(0, 60 - StudyFlow.daysUntil(a.examDate));
        var scoreB = (b.difficulty || 3) * 10 + Math.max(0, 60 - StudyFlow.daysUntil(b.examDate));
        return scoreB - scoreA;
      })[0];
      var dLeft = StudyFlow.daysUntil(topSubject.examDate);
      document.getElementById('priority-insight-text').textContent =
        topSubject.name + ' is prioritized: exam in ' + Math.max(0, dLeft) + ' days with difficulty ' + topSubject.difficulty + '/5.';
    } else {
      document.getElementById('priority-insight-text').textContent = 'Add subjects to see priority recommendations.';
    }

    var container = document.getElementById('schedule-days-container');
    if (upcomingTasks.length === 0) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No upcoming tasks scheduled</p>' +
          '<p class="muted-text">Add subjects or chapters, then click Regenerate schedule.</p>' +
        '</div>';
      return;
    }

    // Group by date
    var groups = {};
    upcomingTasks.forEach(function (t) {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });

    var dates = Object.keys(groups).sort().slice(0, 7);
    container.innerHTML = dates.map(function (dateIso) {
      var items = groups[dateIso];
      var dayTotalMin = items.reduce(function (sum, item) { return sum + (item.durationMinutes || 50); }, 0);
      var h = Math.floor(dayTotalMin / 60);
      var m = dayTotalMin % 60;
      var totalLabel = (h > 0 ? h + 'h ' : '') + (m > 0 ? m + 'm ' : '') + 'total';
      var isToday = dateIso === today;
      var dayTag = isToday ? '<span class="badge badge--primary">Today</span>' : '<span class="badge badge--neutral">Upcoming</span>';

      var rowsHtml = items.map(function (task) {
        var subj = StudyFlow.getSubjectById(state, task.subjectId);
        var subjName = subj ? subj.name : 'Study Task';
        var colorClass = subj && subj.color === 'teal'
          ? 'schedule-task-row--teal'
          : (subj && subj.color === 'amber' ? 'schedule-task-row--amber' : '');
        return (
          '<div class="schedule-task-row ' + colorClass + '">' +
            '<div class="schedule-task-meta">' +
              '<span class="schedule-task-subject">' + StudyFlow.escapeHtml(subjName) + '</span>' +
              '<span class="schedule-task-title">' + StudyFlow.escapeHtml(task.title) + '</span>' +
            '</div>' +
            '<span class="schedule-task-duration">⏱ ' + (task.durationMinutes || 50) + ' min</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="card form-stack">' +
          '<div class="day-group-header">' +
            '<div class="day-group-title">' +
              dayTag +
              '<h4 class="section-heading">' + StudyFlow.formatDateFull(dateIso) + '</h4>' +
            '</div>' +
            '<span class="small-text">' + totalLabel + '</span>' +
          '</div>' +
          rowsHtml +
        '</article>'
      );
    }).join('');
  }

  document.getElementById('btn-regenerate').addEventListener('click', function () {
    StudyFlow.generateSchedule(state);
    renderPlan();
    StudyFlow.showToast('Suggested schedule regenerated from your current subjects.');
  });

  renderPlan();
});
