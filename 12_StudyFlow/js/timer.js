/**
 * StudyFlow Pomodoro & Group Focus Session Timer
 * Working local countdown linked to the selected task or demo group session.
 * All timer state and activity logs remain strictly local in this browser.
 */
(function () {
  const S = window.StudyFlowStorage;
  const N = window.StudyFlowNav;

  function formatMMSS(totalSeconds) {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function getQueryParam(key) {
    try {
      return new URLSearchParams(window.location.search).get(key);
    } catch (e) {
      return null;
    }
  }

  function initGroupSessionPage() {
    const data = S.load();
    const prefs = data.preferences || { focusMinutes: 50, breakMinutes: 10 };

    const paramTaskId = getQueryParam('taskId');
    const paramGroupId = getQueryParam('groupId');

    if (paramTaskId) {
      data.timerState.activeTaskId = paramTaskId;
      const foundTask = (data.tasks || []).find(function (t) { return t.id === paramTaskId; });
      if (foundTask && data.timerState.status === 'idle') {
        const secs = (foundTask.durationMinutes || prefs.focusMinutes || 25) * 60;
        data.timerState.mode = 'focus';
        data.timerState.durationSeconds = secs;
        data.timerState.remainingSeconds = secs;
      }
    }
    if (paramGroupId) {
      data.timerState.activeGroupId = paramGroupId;
      if (data.groups) data.groups.activeGroupId = paramGroupId;
    }

    // Reconcile elapsed time if timer was running before refresh
    if (data.timerState.status === 'running' && data.timerState.lastTickAt) {
      const elapsedSec = Math.floor((Date.now() - data.timerState.lastTickAt) / 1000);
      if (elapsedSec > 0) {
        data.timerState.remainingSeconds = Math.max(0, data.timerState.remainingSeconds - elapsedSec);
        data.timerState.lastTickAt = Date.now();
        if (data.timerState.remainingSeconds === 0) {
          data.timerState.status = 'paused';
        }
      }
    }
    S.save(data);

    let tickInterval = null;

    // DOM elements
    const groupPillEl = document.getElementById('session-group-pill');
    const taskSelectEl = document.getElementById('session-task-select');
    const moduleTitleEl = document.getElementById('session-module-title');
    const moduleSubEl = document.getElementById('session-module-sub');
    const modePillEl = document.getElementById('timer-mode-pill');
    const timeEl = document.getElementById('timer-display');
    const targetLabelEl = document.getElementById('timer-target-label');
    const ringEl = document.getElementById('timer-ring-progress');
    const primaryBtn = document.getElementById('timer-primary-btn');
    const switchModeBtn = document.getElementById('timer-switch-mode-btn');
    const resetBtn = document.getElementById('timer-reset-btn');
    const completeBtn = document.getElementById('timer-complete-btn');
    const endBtn = document.getElementById('timer-end-btn');
    const membersEl = document.getElementById('session-members-list');
    const reactionNoteEl = document.getElementById('session-reaction-note');

    const RADIUS = 104;
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
    if (ringEl) {
      ringEl.style.strokeDasharray = String(CIRCUMFERENCE);
    }

    function getActiveTask() {
      return (data.tasks || []).find(function (t) { return t.id === data.timerState.activeTaskId; }) || null;
    }

    function getActiveGroup() {
      const gid = data.timerState.activeGroupId || (data.groups && data.groups.activeGroupId);
      return (data.groups && data.groups.list || []).find(function (g) { return g.id === gid; }) || null;
    }

    function getFocusSeconds() {
      const task = getActiveTask();
      if (task && task.durationMinutes) return task.durationMinutes * 60;
      return (prefs.focusMinutes || 25) * 60;
    }

    function getBreakSeconds() {
      return (prefs.breakMinutes || 5) * 60;
    }

    function renderTaskSelector() {
      if (!taskSelectEl) return;
      const openTasks = (data.tasks || []).filter(function (t) { return t.status !== 'completed'; });
      const opts = openTasks.map(function (t) {
        const sub = S.getSubjectById(data, t.subjectId);
        return (
          '<option value="' + t.id + '">' +
            N.escapeHtml((sub ? sub.name + ': ' : '') + t.title + ' (' + t.durationMinutes + 'm)') +
          '</option>'
        );
      });
      opts.push('<option value="">Free focus block (' + (prefs.focusMinutes || 25) + 'm)</option>');
      taskSelectEl.innerHTML = opts.join('');
      taskSelectEl.value = data.timerState.activeTaskId || '';
    }

    function renderModuleAndGroup() {
      const group = getActiveGroup();
      const task = getActiveTask();
      const isBreak = data.timerState.mode === 'break';

      if (groupPillEl) {
        groupPillEl.textContent = group ? group.name : 'Personal Focus';
      }

      if (task) {
        const sub = S.getSubjectById(data, task.subjectId);
        moduleTitleEl.textContent = task.title;
        moduleSubEl.textContent =
          (sub ? sub.name + ' • ' : '') +
          (task.durationMinutes || prefs.focusMinutes) +
          '-minute focus block (Session ' +
          Math.min((task.blocksCompleted || 0) + 1, task.blocksTotal || 1) +
          ' of ' +
          (task.blocksTotal || 1) +
          ')';
      } else if (group) {
        moduleTitleEl.textContent = group.nextSession.title;
        moduleSubEl.textContent = group.name + ' • ' + group.nextSession.durationMinutes + '-minute local focus block';
      } else {
        moduleTitleEl.textContent = 'Focused Study Block';
        moduleSubEl.textContent = (prefs.focusMinutes || 25) + '-minute focus / ' + (prefs.breakMinutes || 5) + '-minute break';
      }

      if (membersEl) {
        if (group && group.joined) {
          membersEl.innerHTML = group.members
            .map(function (m) {
              const statusText = m.isYou
                ? (data.timerState.status === 'running'
                    ? (isBreak ? 'On local break' : 'Focusing locally • ' + Math.ceil(data.timerState.remainingSeconds / 60) + 'm left')
                    : 'Timer ' + data.timerState.status)
                : m.status;
              return (
                '<div class="card card--subtle" style="padding:0.75rem 0.9rem;">' +
                  '<div class="row-between">' +
                    '<div class="row-wrap">' +
                      '<span class="avatar-badge ' + (m.isYou ? '' : 'avatar-badge--teal') + '" style="width:34px;height:34px;font-size:0.78rem;">' + N.escapeHtml(m.initials) + '</span>' +
                      '<div>' +
                        '<div class="fw-700 text-sm">' + N.escapeHtml(m.name) + '</div>' +
                        '<div class="text-xs text-muted">' + N.escapeHtml(statusText) + '</div>' +
                      '</div>' +
                    '</div>' +
                    '<span class="pill ' + (m.isYou ? 'pill--purple' : 'pill--neutral') + '">' + (m.isYou ? 'You' : 'Demo') + '</span>' +
                  '</div>' +
                '</div>'
              );
            })
            .join('');
        } else {
          membersEl.innerHTML = '<p class="text-sm text-secondary mb-0">Focusing in solo mode. Join a demo study group in Study Groups to view simulated cohort members.</p>';
        }
      }
    }

    function renderTimer() {
      const ts = data.timerState;
      const isBreak = ts.mode === 'break';

      timeEl.textContent = formatMMSS(ts.remainingSeconds);

      if (modePillEl) {
        modePillEl.textContent = isBreak ? 'Break time (Local)' : 'Focus time (Local)';
        modePillEl.className = 'pill ' + (isBreak ? 'pill--teal' : 'pill--purple');
      }

      if (targetLabelEl) {
        if (ts.status === 'idle') {
          targetLabelEl.textContent = 'Ready to start • ' + Math.round(ts.durationSeconds / 60) + ' min ' + ts.mode;
        } else if (ts.status === 'paused') {
          targetLabelEl.textContent = 'Paused • ' + formatMMSS(ts.remainingSeconds) + ' remaining';
        } else {
          targetLabelEl.textContent = isBreak ? 'Rest & recharge' : 'Focusing on one task';
        }
      }

      if (ringEl) {
        const fraction = ts.durationSeconds > 0 ? ts.remainingSeconds / ts.durationSeconds : 0;
        const offset = CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, fraction)));
        ringEl.style.strokeDashoffset = String(offset);
        ringEl.classList.toggle('is-break', isBreak);
      }

      if (primaryBtn) {
        if (ts.status === 'running') {
          primaryBtn.textContent = 'Pause';
        } else if (ts.status === 'paused') {
          primaryBtn.textContent = 'Resume';
        } else {
          primaryBtn.textContent = isBreak ? 'Start break' : 'Start focus session';
        }
      }

      if (switchModeBtn) {
        switchModeBtn.textContent = isBreak ? 'Switch to focus' : 'Take short break';
      }
    }

    function stopTicker() {
      if (tickInterval) {
        clearInterval(tickInterval);
        tickInterval = null;
      }
    }

    function logCompletedFocus(minutes) {
      const mins = Math.max(1, Math.round(minutes));
      const task = getActiveTask();
      const group = getActiveGroup();

      data.activityLog.push({
        id: S.createId('act'),
        date: S.todayISO(),
        timestamp: new Date().toISOString(),
        subjectId: task ? task.subjectId : null,
        chapterId: task ? task.chapterId : null,
        taskId: task ? task.id : null,
        minutes: mins,
        mode: 'focus',
        groupId: group ? group.id : null
      });

      if (task) {
        task.blocksCompleted = (task.blocksCompleted || 0) + 1;
        if (task.blocksCompleted >= (task.blocksTotal || 1)) {
          task.status = 'completed';
        } else {
          task.status = 'in_progress';
        }
        const sub = S.getSubjectById(data, task.subjectId);
        const ch = S.getChapterById(sub, task.chapterId);
        if (ch) {
          ch.minutesSpent = (ch.minutesSpent || 0) + mins;
          if (task.status === 'completed') {
            ch.status = 'complete';
          } else if (ch.status === 'not_started' || ch.status === 'planned') {
            ch.status = 'in_progress';
          }
        }
      }
      S.save(data);
    }

    function handleTimerFinished() {
      stopTicker();
      const ts = data.timerState;
      ts.status = 'idle';
      ts.lastTickAt = null;
      if (ts.mode === 'focus') {
        const completedMins = Math.round(ts.durationSeconds / 60);
        logCompletedFocus(completedMins);
        ts.mode = 'break';
        ts.durationSeconds = getBreakSeconds();
        ts.remainingSeconds = ts.durationSeconds;
        N.showToast('Focus block complete (' + completedMins + 'm logged)! Break timer is ready.');
      } else {
        ts.mode = 'focus';
        ts.durationSeconds = getFocusSeconds();
        ts.remainingSeconds = ts.durationSeconds;
        N.showToast('Break finished! Ready for your next focus block.');
      }
      S.save(data);
      renderModuleAndGroup();
      renderTimer();
    }

    function startTicker() {
      stopTicker();
      tickInterval = setInterval(function () {
        if (data.timerState.status !== 'running') {
          stopTicker();
          return;
        }
        data.timerState.remainingSeconds = Math.max(0, data.timerState.remainingSeconds - 1);
        data.timerState.lastTickAt = Date.now();
        S.save(data);
        renderTimer();
        if (data.timerState.remainingSeconds <= 0) {
          handleTimerFinished();
        }
      }, 1000);
    }

    if (primaryBtn) {
      primaryBtn.addEventListener('click', function () {
        const ts = data.timerState;
        if (ts.status === 'running') {
          ts.status = 'paused';
          ts.lastTickAt = null;
          stopTicker();
          S.save(data);
        } else {
          if (ts.remainingSeconds <= 0) {
            ts.durationSeconds = ts.mode === 'break' ? getBreakSeconds() : getFocusSeconds();
            ts.remainingSeconds = ts.durationSeconds;
          }
          ts.status = 'running';
          ts.lastTickAt = Date.now();
          S.save(data);
          startTicker();
        }
        renderModuleAndGroup();
        renderTimer();
      });
    }

    if (switchModeBtn) {
      switchModeBtn.addEventListener('click', function () {
        stopTicker();
        const nextMode = data.timerState.mode === 'focus' ? 'break' : 'focus';
        data.timerState.mode = nextMode;
        data.timerState.status = 'idle';
        data.timerState.lastTickAt = null;
        data.timerState.durationSeconds = nextMode === 'break' ? getBreakSeconds() : getFocusSeconds();
        data.timerState.remainingSeconds = data.timerState.durationSeconds;
        S.save(data);
        renderModuleAndGroup();
        renderTimer();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        stopTicker();
        data.timerState.status = 'idle';
        data.timerState.lastTickAt = null;
        data.timerState.durationSeconds =
          data.timerState.mode === 'break' ? getBreakSeconds() : getFocusSeconds();
        data.timerState.remainingSeconds = data.timerState.durationSeconds;
        S.save(data);
        renderModuleAndGroup();
        renderTimer();
        N.showToast('Timer reset.');
      });
    }

    if (completeBtn) {
      completeBtn.addEventListener('click', function () {
        stopTicker();
        const ts = data.timerState;
        const elapsedMins = Math.max(
          1,
          Math.round((ts.durationSeconds - ts.remainingSeconds) / 60) || Math.round(ts.durationSeconds / 60)
        );
        if (ts.mode === 'focus') {
          logCompletedFocus(elapsedMins);
          N.showToast('Session marked complete (' + elapsedMins + ' min saved locally).');
        } else {
          N.showToast('Break completed.');
        }
        ts.mode = 'focus';
        ts.status = 'idle';
        ts.lastTickAt = null;
        ts.durationSeconds = getFocusSeconds();
        ts.remainingSeconds = ts.durationSeconds;
        S.save(data);
        renderTaskSelector();
        renderModuleAndGroup();
        renderTimer();
      });
    }

    if (endBtn) {
      endBtn.addEventListener('click', function () {
        stopTicker();
        const ts = data.timerState;
        const elapsedMins = Math.floor((ts.durationSeconds - ts.remainingSeconds) / 60);
        if (ts.mode === 'focus' && elapsedMins >= 1) {
          logCompletedFocus(elapsedMins);
          N.showToast('Session ended early. Logged ' + elapsedMins + ' min of focus.');
        } else {
          N.showToast('Session ended.');
        }
        ts.mode = 'focus';
        ts.status = 'idle';
        ts.lastTickAt = null;
        ts.durationSeconds = getFocusSeconds();
        ts.remainingSeconds = ts.durationSeconds;
        S.save(data);
        renderModuleAndGroup();
        renderTimer();
      });
    }

    if (taskSelectEl) {
      taskSelectEl.addEventListener('change', function () {
        stopTicker();
        data.timerState.activeTaskId = taskSelectEl.value || null;
        data.timerState.mode = 'focus';
        data.timerState.status = 'idle';
        data.timerState.lastTickAt = null;
        data.timerState.durationSeconds = getFocusSeconds();
        data.timerState.remainingSeconds = data.timerState.durationSeconds;
        S.save(data);
        renderModuleAndGroup();
        renderTimer();
      });
    }

    document.querySelectorAll('[data-reaction]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const label = btn.getAttribute('data-reaction');
        if (reactionNoteEl) {
          reactionNoteEl.textContent = 'Local status check-in set: "' + label + '" (visible only in this local demo).';
        }
      });
    });

    renderTaskSelector();
    renderModuleAndGroup();
    renderTimer();
    if (data.timerState.status === 'running') {
      startTicker();
    }
  }

  window.StudyFlowTimer = {
    initGroupSessionPage: initGroupSessionPage
  };
})();
