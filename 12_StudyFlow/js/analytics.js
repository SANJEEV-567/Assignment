/**
 * StudyFlow Consistency & Analytics Module
 * Computes all statistics strictly from locally saved activityLog, tasks, and subjects.
 */
(function () {
  const S = window.StudyFlowStorage;
  const N = window.StudyFlowNav;

  function initConsistencyPage() {
    const data = S.load();
    const weekDates = S.getWeekDates(S.todayISO());
    const studyDays = (data.preferences && data.preferences.studyDays) || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = S.todayISO();

    const rangeLabelEl = document.getElementById('consistency-week-range');
    const dayCounterEl = document.getElementById('consistency-day-counter');
    const gridEl = document.getElementById('consistency-rhythm-grid');
    const summaryTextEl = document.getElementById('consistency-insight-text');

    if (rangeLabelEl) {
      rangeLabelEl.textContent =
        'Week of ' + S.formatDateShort(weekDates[0]) + ' \u2013 ' + S.formatDateShort(weekDates[6]);
    }

    const todayIdx = Math.max(1, weekDates.indexOf(today) + 1);
    if (dayCounterEl) {
      dayCounterEl.textContent = 'Day ' + todayIdx + ' of 7';
    }

    // Sum locally logged focus minutes per day of this week
    const minutesByDate = {};
    (data.activityLog || []).forEach(function (entry) {
      if (entry.mode === 'focus') {
        minutesByDate[entry.date] = (minutesByDate[entry.date] || 0) + (entry.minutes || 0);
      }
    });

    let completedDaysCount = 0;
    let totalWeekMinutes = 0;

    if (gridEl) {
      gridEl.innerHTML = weekDates
        .map(function (dateISO) {
          const dayKey = S.getDayKey(dateISO);
          const mins = minutesByDate[dateISO] || 0;
          totalWeekMinutes += mins;
          const isStudyDay = studyDays.indexOf(dayKey) !== -1;
          const isCompleted = mins > 0;
          if (isCompleted) completedDaysCount++;

          let cls = 'rhythm-day';
          let circleText = '&#9711;';
          let subText = isStudyDay ? 'Plan' : 'Rest';

          if (isCompleted) {
            cls += ' rhythm-day--done';
            circleText = '&#10003;';
            subText = (mins / 60).toFixed(1) + 'h';
          } else if (!isStudyDay) {
            cls += ' rhythm-day--rest';
            circleText = '&#9790;';
            subText = 'Rest';
          } else if (dateISO < today) {
            subText = 'Open';
          }

          return (
            '<div class="' + cls + '">' +
              '<span class="text-xs fw-700">' + dayKey + '</span>' +
              '<span class="rhythm-day__circle" aria-hidden="true">' + circleText + '</span>' +
              '<span class="text-xs fw-600">' + subText + '</span>' +
            '</div>'
          );
        })
        .join('');
    }

    if (summaryTextEl) {
      const hoursStr = (totalWeekMinutes / 60).toFixed(1);
      if (completedDaysCount === 0) {
        summaryTextEl.textContent =
          'No focus blocks recorded yet this week. Starting one short session today builds gentle momentum.';
      } else {
        summaryTextEl.textContent =
          'You completed study sessions on ' +
          completedDaysCount +
          ' day' +
          (completedDaysCount === 1 ? '' : 's') +
          ' this week (' +
          hoursStr +
          ' hours logged locally). Plans are flexible—adjust upcoming days anytime if your schedule shifts.';
      }
    }
  }

  function initAnalyticsPage() {
    const data = S.load();
    let timeframe = 'week'; // 'week' | 'month' | 'all'

    const filterBtns = document.querySelectorAll('[data-analytics-range]');
    const greetingEl = document.getElementById('analytics-greeting');
    const focusHoursEl = document.getElementById('analytics-focus-hours');
    const blocksCountEl = document.getElementById('analytics-blocks-count');
    const completedChaptersEl = document.getElementById('analytics-chapters-count');
    const subjectsCountEl = document.getElementById('analytics-subjects-count');
    const goalBadgeEl = document.getElementById('analytics-goal-badge');
    const chartEl = document.getElementById('analytics-bar-chart');
    const chartSummaryEl = document.getElementById('analytics-chart-summary');
    const syllabusListEl = document.getElementById('analytics-syllabus-list');
    const exportBtn = document.getElementById('analytics-export-btn');

    const user = (data.meta && data.meta.user) || { name: 'Student' };
    if (greetingEl) {
      greetingEl.textContent = 'Local study summary for ' + user.name;
    }

    function filterLogs() {
      const today = S.todayISO();
      const weekDates = S.getWeekDates(today);
      const weekStart = weekDates[0];
      const monthStart = S.addDaysISO(today, -29);
      return (data.activityLog || []).filter(function (entry) {
        if (entry.mode !== 'focus') return false;
        if (timeframe === 'week') return entry.date >= weekStart && entry.date <= weekDates[6];
        if (timeframe === 'month') return entry.date >= monthStart;
        return true;
      });
    }

    function render() {
      filterBtns.forEach(function (btn) {
        const r = btn.getAttribute('data-analytics-range');
        btn.classList.toggle('is-active', r === timeframe);
        btn.setAttribute('aria-pressed', String(r === timeframe));
      });

      const logs = filterLogs();
      const totalMinutes = logs.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
      const totalHours = (totalMinutes / 60).toFixed(1);

      let completeChapters = 0;
      let totalChapters = 0;
      (data.subjects || []).forEach(function (sub) {
        (sub.chapters || []).forEach(function (ch) {
          totalChapters++;
          if (ch.status === 'complete') completeChapters++;
        });
      });

      const completedTasks = (data.tasks || []).filter(function (t) { return t.status === 'completed'; }).length;

      if (focusHoursEl) focusHoursEl.textContent = totalHours + ' hours';
      if (blocksCountEl) blocksCountEl.textContent = logs.length + ' locally recorded focus blocks';
      if (completedChaptersEl) completedChaptersEl.textContent = completeChapters + ' / ' + totalChapters;
      if (subjectsCountEl) {
        subjectsCountEl.textContent =
          completedTasks + ' completed tasks across ' + (data.subjects || []).length + ' subjects';
      }

      const dailyGoal = Number((data.preferences && data.preferences.dailyHours) || 2);
      if (goalBadgeEl) goalBadgeEl.textContent = 'Target: ' + dailyGoal.toFixed(1) + 'h/day';

      // Build 7-day chart for current week
      const weekDates = S.getWeekDates(S.todayISO());
      const studyDays = (data.preferences && data.preferences.studyDays) || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const minsByDate = {};
      (data.activityLog || []).forEach(function (entry) {
        if (entry.mode === 'focus') {
          minsByDate[entry.date] = (minsByDate[entry.date] || 0) + (entry.minutes || 0);
        }
      });

      const maxHours = Math.max(
        dailyGoal,
        2.0,
        ...weekDates.map(function (d) { return (minsByDate[d] || 0) / 60; })
      );

      let activeDays = 0;
      if (chartEl) {
        chartEl.innerHTML = weekDates
          .map(function (dateISO) {
            const key = S.getDayKey(dateISO);
            const hrs = (minsByDate[dateISO] || 0) / 60;
            if (hrs > 0) activeDays++;
            const isStudyDay = studyDays.indexOf(key) !== -1;
            const heightPct = hrs > 0 ? Math.max(12, Math.round((hrs / maxHours) * 100)) : 8;
            const barClass = hrs > 0
              ? 'bar-col__bar'
              : (isStudyDay ? 'bar-col__bar bar-col__bar--planned' : 'bar-col__bar bar-col__bar--rest');
            const labelVal = hrs > 0 ? hrs.toFixed(1) + 'h' : (isStudyDay ? '0h' : 'Rest');
            return (
              '<div class="bar-col">' +
                '<span class="bar-col__value">' + labelVal + '</span>' +
                '<div class="' + barClass + '" style="height:' + heightPct + '%;" aria-label="' + key + ': ' + labelVal + '"></div>' +
                '<span class="bar-col__label">' + key + '</span>' +
              '</div>'
            );
          })
          .join('');
      }

      if (chartSummaryEl) {
        chartSummaryEl.textContent =
          'Summary: ' +
          totalHours +
          ' focus hours recorded from ' +
          logs.length +
          ' completed blocks (' +
          activeDays +
          ' active study days this week). All figures reflect local browser activity only.';
      }

      // Subject-level syllabus progress
      if (syllabusListEl) {
        if (!data.subjects.length) {
          syllabusListEl.innerHTML = '<p class="text-secondary mb-0">No subjects added yet.</p>';
        } else {
          syllabusListEl.innerHTML = data.subjects
            .map(function (sub) {
              const chs = sub.chapters || [];
              const done = chs.filter(function (c) { return c.status === 'complete'; }).length;
              const pct = chs.length ? Math.round((done / chs.length) * 100) : 0;
              const left = S.daysUntil(sub.examDate);
              const fillClass = sub.color === 'teal' ? 'progress-fill progress-fill--teal' : 'progress-fill';
              return (
                '<div class="card card--subtle" style="padding:1rem;">' +
                  '<div class="row-between mb-1">' +
                    '<strong>' + N.escapeHtml(sub.name) + '</strong>' +
                    '<span class="pill pill--neutral">' + Math.max(0, left) + ' days left</span>' +
                  '</div>' +
                  '<div class="text-sm text-secondary mb-1">' + done + ' of ' + chs.length + ' chapters complete (' + pct + '%)</div>' +
                  '<div class="progress-track mb-1"><div class="' + fillClass + '" style="width:' + pct + '%;"></div></div>' +
                  '<div class="row-between text-xs text-muted">' +
                    '<span>' + (chs.length - done) + ' chapters remaining</span>' +
                    '<span>Exam: ' + N.escapeHtml(S.formatDateShort(sub.examDate)) + '</span>' +
                  '</div>' +
                '</div>'
              );
            })
            .join('');
        }
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        timeframe = btn.getAttribute('data-analytics-range');
        render();
      });
    });

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        const logs = filterLogs();
        const totalMins = logs.reduce(function (s, l) { return s + (l.minutes || 0); }, 0);
        const lines = [
          'StudyFlow Local Study Summary',
          'Generated: ' + new Date().toLocaleString(),
          'Range: ' + timeframe,
          'Total Focus Time: ' + (totalMins / 60).toFixed(1) + ' hours (' + logs.length + ' sessions)',
          '',
          'Subjects:'
        ];
        (data.subjects || []).forEach(function (sub) {
          const chs = sub.chapters || [];
          const done = chs.filter(function (c) { return c.status === 'complete'; }).length;
          lines.push('- ' + sub.name + ': ' + done + '/' + chs.length + ' chapters complete (Exam ' + sub.examDate + ')');
        });
        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'studyflow-summary.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        N.showToast('Downloaded local study summary.');
      });
    }

    render();
  }

  window.StudyFlowAnalytics = {
    initConsistencyPage: initConsistencyPage,
    initAnalyticsPage: initAnalyticsPage
  };
})();
