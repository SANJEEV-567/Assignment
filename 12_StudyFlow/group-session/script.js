document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var CIRCUMFERENCE = 2 * Math.PI * 94; // 590.62
  var focusSeconds = (state.preferences.focusMinutes || 25) * 60;
  var breakSeconds = (state.preferences.breakMinutes || 5) * 60;

  var phase = 'focus'; // 'focus' | 'break'
  var totalSeconds = focusSeconds;
  var remainingSeconds = focusSeconds;
  var isRunning = false;
  var hasStarted = false;
  var intervalId = null;

  var displayEl = document.getElementById('timer-display');
  var ringEl = document.getElementById('timer-ring-fg');
  var subStatusEl = document.getElementById('timer-sub-status');
  var stateBadgeEl = document.getElementById('timer-state-badge');
  var phaseLabelEl = document.getElementById('timer-phase-label');
  var toggleBtn = document.getElementById('btn-timer-toggle');
  var breakBtn = document.getElementById('btn-timer-break');
  var resetBtn = document.getElementById('btn-timer-reset');
  var taskSelectEl = document.getElementById('session-task-select');
  var activeHeadingEl = document.getElementById('active-module-heading');
  var bannerEl = document.getElementById('session-complete-banner');

  document.getElementById('active-cycle-label').textContent =
    (state.preferences.focusMinutes || 25) + 'm focus / ' + (state.preferences.breakMinutes || 5) + 'm break';

  function formatMMSS(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function populateTaskSelect() {
    var options = [];
    (state.tasks || []).filter(function (t) { return t.status !== 'completed'; }).forEach(function (t) {
      var subj = StudyFlow.getSubjectById(state, t.subjectId);
      options.push({
        value: 'task:' + t.id,
        label: (subj ? subj.name + ' — ' : '') + t.title
      });
    });

    (state.groups || []).filter(function (g) { return g.joined; }).forEach(function (g) {
      options.push({
        value: 'group:' + g.id,
        label: 'Group: ' + g.name + ' (' + g.nextSession.title + ')'
      });
    });

    if (options.length === 0) {
      options.push({ value: 'custom:general', label: 'General Focus Session' });
    }

    taskSelectEl.innerHTML = options.map(function (opt) {
      return '<option value="' + StudyFlow.escapeHtml(opt.value) + '">' + StudyFlow.escapeHtml(opt.label) + '</option>';
    }).join('');

    var ctx = state.activeSessionContext || {};
    if (ctx.mode === 'group' && ctx.groupId) {
      taskSelectEl.value = 'group:' + ctx.groupId;
    } else if (ctx.taskId) {
      taskSelectEl.value = 'task:' + ctx.taskId;
    } else if (ctx.chapterId && ctx.subjectId) {
      var subj = StudyFlow.getSubjectById(state, ctx.subjectId);
      var ch = subj && subj.chapters.find(function (c) { return c.id === ctx.chapterId; });
      if (ch) {
        var customOpt = document.createElement('option');
        customOpt.value = 'chapter:' + subj.id + ':' + ch.id;
        customOpt.textContent = subj.name + ' — ' + ch.title;
        taskSelectEl.prepend(customOpt);
        taskSelectEl.value = customOpt.value;
      }
    }
    updateActiveHeading();
  }

  function updateActiveHeading() {
    var selectedText = taskSelectEl.options[taskSelectEl.selectedIndex]
      ? taskSelectEl.options[taskSelectEl.selectedIndex].textContent
      : 'Focus Session';
    activeHeadingEl.textContent = selectedText;
    var backLink = document.getElementById('session-back-link');
    if (taskSelectEl.value.indexOf('group:') === 0) {
      backLink.href = '../group-overview/index.html';
    } else {
      backLink.href = '../study-planner/index.html';
    }
  }

  function renderTimer() {
    displayEl.textContent = formatMMSS(remainingSeconds);
    var ratio = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
    var offset = CIRCUMFERENCE * (1 - ratio);
    ringEl.setAttribute('stroke-dashoffset', offset.toFixed(2));
    ringEl.classList.toggle('timer-ring-fg--break', phase === 'break');

    if (phase === 'break') {
      phaseLabelEl.textContent = 'Short Break';
      phaseLabelEl.className = 'badge badge--success';
      breakBtn.textContent = '⏱ Focus mode';
    } else {
      phaseLabelEl.textContent = 'Focus Block';
      phaseLabelEl.className = 'badge badge--primary';
      breakBtn.textContent = '☕ Short break';
    }

    if (isRunning) {
      toggleBtn.textContent = '⏸ Pause';
      stateBadgeEl.textContent = phase === 'break' ? '● On break' : '● Focusing now';
      stateBadgeEl.className = phase === 'break' ? 'badge badge--success' : 'badge badge--primary';
      subStatusEl.textContent = formatMMSS(remainingSeconds) + ' remaining';
    } else if (remainingSeconds === 0) {
      toggleBtn.textContent = '▶ Start again';
      stateBadgeEl.textContent = '✓ Block complete';
      stateBadgeEl.className = 'badge badge--success';
      subStatusEl.textContent = 'Block finished! Log or start break.';
    } else if (hasStarted && remainingSeconds < totalSeconds) {
      toggleBtn.textContent = '▶ Resume';
      stateBadgeEl.textContent = '⏸ Paused';
      stateBadgeEl.className = 'badge badge--warning';
      subStatusEl.textContent = 'Paused at ' + formatMMSS(remainingSeconds);
    } else {
      toggleBtn.textContent = '▶ Start focus';
      stateBadgeEl.textContent = 'Ready';
      stateBadgeEl.className = 'badge badge--neutral';
      subStatusEl.textContent = 'Tap Start to begin';
    }
  }

  function stopInterval() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    isRunning = false;
  }

  function startTimer() {
    if (isRunning) return;
    if (remainingSeconds <= 0) {
      remainingSeconds = totalSeconds;
    }
    isRunning = true;
    hasStarted = true;
    intervalId = setInterval(function () {
      remainingSeconds--;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        stopInterval();
        StudyFlow.showToast(phase === 'focus' ? 'Focus block finished! Mark complete to log it.' : 'Break finished! Ready for focus.');
      }
      renderTimer();
    }, 1000);
    renderTimer();
  }

  function pauseTimer() {
    stopInterval();
    renderTimer();
  }

  function resetTimer(targetPhase) {
    stopInterval();
    phase = targetPhase || phase;
    totalSeconds = phase === 'break' ? breakSeconds : focusSeconds;
    remainingSeconds = totalSeconds;
    hasStarted = false;
    renderTimer();
  }

  toggleBtn.addEventListener('click', function () {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  breakBtn.addEventListener('click', function () {
    resetTimer(phase === 'focus' ? 'break' : 'focus');
  });

  resetBtn.addEventListener('click', function () {
    resetTimer(phase);
    StudyFlow.showToast('Timer reset.');
  });

  taskSelectEl.addEventListener('change', updateActiveHeading);

  document.querySelectorAll('[data-checkin]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var grp = StudyFlow.getActiveGroup(state);
      var msgText = chip.getAttribute('data-checkin');
      if (grp && grp.joined) {
        grp.messages.unshift({
          id: StudyFlow.makeId('msg'),
          author: state.user.name || 'Alex M.',
          role: 'You',
          tag: 'Session Check-in',
          time: 'Just now',
          body: msgText,
          noteTitle: '',
          rsvpCount: 0,
          isDemo: false
        });
        StudyFlow.saveState(state);
        StudyFlow.showToast('Posted local check-in to ' + grp.name + '.');
      } else {
        StudyFlow.showToast('Check-in noted locally: ' + msgText);
      }
    });
  });

  document.getElementById('btn-complete-session').addEventListener('click', function () {
    stopInterval();
    var elapsedMin = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60));
    var loggedMinutes = remainingSeconds === totalSeconds ? (state.preferences.focusMinutes || 25) : Math.max(elapsedMin, 5);

    var val = taskSelectEl.value;
    var subjectId = state.subjects[0] ? state.subjects[0].id : null;
    var chapterTitle = activeHeadingEl.textContent;
    var groupId = null;

    if (val.indexOf('task:') === 0) {
      var taskId = val.slice(5);
      var task = state.tasks.find(function (t) { return t.id === taskId; });
      if (task) {
        subjectId = task.subjectId;
        chapterTitle = task.title;
        task.blocksDone = (task.blocksDone || 0) + 1;
        task.status = task.blocksDone >= (task.blocksTotal || 1) ? 'completed' : 'in_progress';
        if (task.chapterId) {
          var subj = StudyFlow.getSubjectById(state, task.subjectId);
          var ch = subj && subj.chapters.find(function (c) { return c.id === task.chapterId; });
          if (ch) {
            ch.loggedMinutes = (ch.loggedMinutes || 0) + loggedMinutes;
            if (task.status === 'completed') ch.status = 'completed';
          }
        }
      }
    } else if (val.indexOf('chapter:') === 0) {
      var parts = val.split(':');
      subjectId = parts[1];
      var subjObj = StudyFlow.getSubjectById(state, subjectId);
      var chObj = subjObj && subjObj.chapters.find(function (c) { return c.id === parts[2]; });
      if (chObj) {
        chObj.loggedMinutes = (chObj.loggedMinutes || 0) + loggedMinutes;
        chObj.status = 'in_progress';
        chapterTitle = chObj.title;
      }
    } else if (val.indexOf('group:') === 0) {
      groupId = val.slice(6);
      var grp = StudyFlow.getGroupById(state, groupId);
      if (grp) {
        grp.completedSharedBlocks = Math.min(grp.sharedGoalBlocks, (grp.completedSharedBlocks || 0) + 1);
        var you = grp.members.find(function (m) { return m.isYou; });
        if (you) you.sessionsAttended = (you.sessionsAttended || 0) + 1;
        grp.messages.unshift({
          id: StudyFlow.makeId('msg'),
          author: state.user.name || 'Alex M.',
          role: 'You',
          tag: 'Milestone Completed',
          time: 'Just now',
          body: 'Completed a ' + loggedMinutes + '-minute local focus block for ' + grp.nextSession.title + '.',
          noteTitle: '',
          rsvpCount: 0,
          isDemo: false
        });
      }
    }

    state.studyLogs.push({
      id: StudyFlow.makeId('log'),
      date: StudyFlow.getTodayISO(),
      minutes: loggedMinutes,
      subjectId: subjectId,
      chapterTitle: chapterTitle,
      groupId: groupId,
      isSample: false
    });
    state.isSampleData = false;
    StudyFlow.saveState(state);

    bannerEl.innerHTML =
      '<strong>Session logged!</strong> Added ' + loggedMinutes + ' minutes for "' +
      StudyFlow.escapeHtml(chapterTitle) + '". ' +
      '<a href="../study-analytics/index.html">View Analytics</a>';
    bannerEl.classList.remove('hidden');
    resetTimer('focus');
  });

  document.getElementById('btn-end-early').addEventListener('click', function () {
    resetTimer('focus');
    bannerEl.classList.add('hidden');
    StudyFlow.showToast('Session ended without logging.');
  });

  populateTaskSelect();
  renderTimer();
});
