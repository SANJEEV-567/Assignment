document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var currentView = 'week'; // 'day' | 'week' | 'list'
  var selectedSubjectId = 'all';
  var rescheduleTaskId = null;

  var viewTabs = document.querySelectorAll('[data-view]');
  var subjectFiltersEl = document.getElementById('planner-subject-filters');
  var missedSectionEl = document.getElementById('missed-tasks-section');
  var missedListEl = document.getElementById('missed-tasks-list');
  var tasksContainerEl = document.getElementById('planner-tasks-container');

  var addModalEl = document.getElementById('add-task-modal');
  var addFormEl = document.getElementById('add-task-form');
  var addSubjectSelect = document.getElementById('new-task-subject');
  var addTitleInput = document.getElementById('new-task-title');
  var addDateInput = document.getElementById('new-task-date');
  var addDurationSelect = document.getElementById('new-task-duration');
  var addErrorEl = document.getElementById('add-task-error');

  var reschedModalEl = document.getElementById('reschedule-modal');
  var reschedLabelEl = document.getElementById('reschedule-task-label');
  var reschedDateInput = document.getElementById('reschedule-date-input');

  function renderSubjectFilters() {
    var chips = ['<button type="button" class="chip-btn ' + (selectedSubjectId === 'all' ? 'chip-btn--active' : '') + '" data-filter-subj="all">All subjects</button>'];
    state.subjects.forEach(function (subj) {
      var active = selectedSubjectId === subj.id;
      chips.push(
        '<button type="button" class="chip-btn ' + (active ? 'chip-btn--active' : '') + '" data-filter-subj="' + StudyFlow.escapeHtml(subj.id) + '">' +
        StudyFlow.escapeHtml(subj.name) +
        '</button>'
      );
    });
    subjectFiltersEl.innerHTML = chips.join('');
  }

  function taskStatusBadge(status) {
    if (status === 'completed') return '<span class="badge badge--success">✓ Complete</span>';
    if (status === 'in_progress') return '<span class="badge badge--primary">● In progress</span>';
    if (status === 'missed') return '<span class="badge badge--danger">⚠ Missed</span>';
    return '<span class="badge badge--neutral">📅 Planned</span>';
  }

  function renderTaskCard(task) {
    var subj = StudyFlow.getSubjectById(state, task.subjectId);
    var subjName = subj ? subj.name : 'Study Task';
    var colorClass = task.status === 'missed'
      ? 'task-card--missed'
      : (subj && subj.color === 'teal' ? 'task-card--teal' : (subj && subj.color === 'amber' ? 'task-card--amber' : ''));

    var focusLabel = task.status === 'in_progress' ? '▶ Resume focus' : '▶ Start focus session';
    var doneLabel = task.status === 'completed' ? 'Reopen' : 'Mark complete';

    return (
      '<article class="card task-card ' + colorClass + '">' +
        '<div class="task-card__top">' +
          '<div class="task-card__badges">' +
            '<span class="badge badge--neutral">' + StudyFlow.escapeHtml(subjName) + '</span>' +
            taskStatusBadge(task.status) +
          '</div>' +
          '<span class="badge badge--primary">' + (task.durationMinutes || 50) + 'm</span>' +
        '</div>' +
        '<div>' +
          '<h4 class="section-heading">' + StudyFlow.escapeHtml(task.title) + '</h4>' +
          '<p class="small-text">' + StudyFlow.formatDateFull(task.date) +
            (task.scheduledTime ? ' • ' + StudyFlow.escapeHtml(task.scheduledTime) : '') +
            ' • ' + (task.blocksDone || 0) + ' of ' + (task.blocksTotal || 2) + ' blocks done' +
          '</p>' +
        '</div>' +
        '<div class="task-card__actions">' +
          (task.status !== 'completed'
            ? '<button type="button" class="btn btn--primary btn--sm" data-focus-task="' + StudyFlow.escapeHtml(task.id) + '">' + focusLabel + '</button>'
            : '') +
          '<button type="button" class="btn btn--secondary btn--sm" data-complete-task="' + StudyFlow.escapeHtml(task.id) + '">' + doneLabel + '</button>' +
          '<button type="button" class="btn btn--outline btn--sm" data-reschedule-task="' + StudyFlow.escapeHtml(task.id) + '">Reschedule</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-delete-task="' + StudyFlow.escapeHtml(task.id) + '" aria-label="Remove task">Remove</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPlanner() {
    var today = StudyFlow.getTodayISO();
    var sessionsPerDay = Math.max(1, Math.round(((state.preferences.dailyHours || 2) * 60) / 50));
    document.getElementById('target-sessions-text').textContent =
      'Target: ' + sessionsPerDay + ' session' + (sessionsPerDay === 1 ? '' : 's') + '/day (' + state.preferences.dailyHours + 'h)';

    var allTasks = (state.tasks || []).filter(function (t) {
      return selectedSubjectId === 'all' || t.subjectId === selectedSubjectId;
    });

    // Missed tasks section
    var missedTasks = allTasks.filter(function (t) { return t.status === 'missed'; });
    if (missedTasks.length > 0) {
      missedSectionEl.classList.remove('hidden');
      missedListEl.innerHTML = missedTasks.map(renderTaskCard).join('');
    } else {
      missedSectionEl.classList.add('hidden');
      missedListEl.innerHTML = '';
    }

    var activeTasks = allTasks.filter(function (t) { return t.status !== 'missed'; });
    if (currentView === 'day') {
      activeTasks = activeTasks.filter(function (t) { return t.date === today; });
    } else if (currentView === 'week') {
      var weekLimit = StudyFlow.addDaysISO(today, 6);
      activeTasks = activeTasks.filter(function (t) { return t.date >= today && t.date <= weekLimit; });
    }

    activeTasks.sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });

    if (activeTasks.length === 0) {
      tasksContainerEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No tasks in this view</p>' +
          '<p class="muted-text">Add a study task or switch to Week or List view.</p>' +
          '<button type="button" class="btn btn--primary btn--sm" id="empty-add-task-btn">+ Add study task</button>' +
        '</div>';
      var emptyBtn = document.getElementById('empty-add-task-btn');
      if (emptyBtn) emptyBtn.addEventListener('click', openAddTaskModal);
      return;
    }

    if (currentView === 'list') {
      tasksContainerEl.innerHTML = activeTasks.map(renderTaskCard).join('');
      return;
    }

    // Group by date for Day / Week views
    var groups = {};
    activeTasks.forEach(function (t) {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });

    var dates = Object.keys(groups).sort();
    tasksContainerEl.innerHTML = dates.map(function (dateIso) {
      var list = groups[dateIso];
      var totalMin = list.reduce(function (sum, item) { return sum + (item.durationMinutes || 50); }, 0);
      var hrs = Math.floor(totalMin / 60);
      var mins = totalMin % 60;
      var totalText = (hrs > 0 ? hrs + 'h ' : '') + (mins > 0 ? mins + 'm ' : '') + 'total';
      var isToday = dateIso === today;

      return (
        '<section class="form-stack">' +
          '<div class="day-section-header">' +
            '<div class="day-section-title">' +
              '<h3 class="section-heading">' + StudyFlow.formatDateFull(dateIso) + '</h3>' +
              (isToday ? '<span class="badge badge--primary">Today</span>' : '') +
            '</div>' +
            '<span class="small-text">' + totalText + '</span>' +
          '</div>' +
          list.map(renderTaskCard).join('') +
        '</section>'
      );
    }).join('');
  }

  function openAddTaskModal() {
    addErrorEl.classList.add('hidden');
    if (!state.subjects.length) {
      StudyFlow.showToast('Add a subject first in Add Subjects.');
      return;
    }
    addSubjectSelect.innerHTML = state.subjects.map(function (s) {
      return '<option value="' + StudyFlow.escapeHtml(s.id) + '">' + StudyFlow.escapeHtml(s.name) + '</option>';
    }).join('');
    addTitleInput.value = '';
    addDateInput.value = StudyFlow.getTodayISO();
    addModalEl.hidden = false;
    addTitleInput.focus();
  }

  function openRescheduleModal(taskId) {
    var task = state.tasks.find(function (t) { return t.id === taskId; });
    if (!task) return;
    rescheduleTaskId = taskId;
    reschedLabelEl.textContent = 'Moving "' + task.title + '" (currently ' + StudyFlow.formatDateShort(task.date) + ')';
    reschedDateInput.value = StudyFlow.getTodayISO();
    reschedModalEl.hidden = false;
    reschedDateInput.focus();
  }

  function moveTaskToDate(newDate) {
    var task = state.tasks.find(function (t) { return t.id === rescheduleTaskId; });
    if (!task) return;
    task.date = newDate;
    if (task.status === 'missed') task.status = 'planned';
    state.isSampleData = false;
    StudyFlow.saveState(state);
    reschedModalEl.hidden = true;
    renderPlanner();
    StudyFlow.showToast('Task rescheduled to ' + StudyFlow.formatDateFull(newDate) + '.');
  }

  viewTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      currentView = tab.getAttribute('data-view');
      viewTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('segmented-tab--active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderPlanner();
    });
  });

  subjectFiltersEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-filter-subj]');
    if (!btn) return;
    selectedSubjectId = btn.getAttribute('data-filter-subj');
    renderSubjectFilters();
    renderPlanner();
  });

  document.addEventListener('click', function (e) {
    var focusBtn = e.target.closest('[data-focus-task]');
    if (focusBtn) {
      var tid = focusBtn.getAttribute('data-focus-task');
      var t = state.tasks.find(function (item) { return item.id === tid; });
      if (!t) return;
      state.activeSessionContext = {
        mode: 'task',
        taskId: t.id,
        subjectId: t.subjectId,
        chapterId: t.chapterId,
        groupId: state.activeGroupId
      };
      StudyFlow.saveState(state);
      window.location.href = '../group-session/index.html';
      return;
    }

    var compBtn = e.target.closest('[data-complete-task]');
    if (compBtn) {
      var cid = compBtn.getAttribute('data-complete-task');
      var task = state.tasks.find(function (item) { return item.id === cid; });
      if (!task) return;
      var wasDone = task.status === 'completed';
      task.status = wasDone ? 'planned' : 'completed';
      if (!wasDone) {
        task.blocksDone = task.blocksTotal || 2;
        state.studyLogs.push({
          id: StudyFlow.makeId('log'),
          date: StudyFlow.getTodayISO(),
          minutes: task.durationMinutes || 50,
          subjectId: task.subjectId,
          chapterTitle: task.title,
          groupId: null,
          isSample: false
        });
        if (task.chapterId) {
          var subj = StudyFlow.getSubjectById(state, task.subjectId);
          var ch = subj && subj.chapters.find(function (c) { return c.id === task.chapterId; });
          if (ch) {
            ch.status = 'completed';
            ch.loggedMinutes = (ch.loggedMinutes || 0) + (task.durationMinutes || 50);
          }
        }
      }
      state.isSampleData = false;
      StudyFlow.saveState(state);
      renderPlanner();
      StudyFlow.showToast(wasDone ? 'Task reopened.' : 'Task completed and logged.');
      return;
    }

    var reschedBtn = e.target.closest('[data-reschedule-task]');
    if (reschedBtn) {
      openRescheduleModal(reschedBtn.getAttribute('data-reschedule-task'));
      return;
    }

    var delBtn = e.target.closest('[data-delete-task]');
    if (delBtn) {
      var did = delBtn.getAttribute('data-delete-task');
      state.tasks = state.tasks.filter(function (item) { return item.id !== did; });
      state.isSampleData = false;
      StudyFlow.saveState(state);
      renderPlanner();
      StudyFlow.showToast('Task removed from planner.');
    }
  });

  document.getElementById('btn-open-add-task').addEventListener('click', openAddTaskModal);
  document.getElementById('btn-close-add-task').addEventListener('click', function () { addModalEl.hidden = true; });
  document.getElementById('btn-close-reschedule').addEventListener('click', function () { reschedModalEl.hidden = true; });

  addModalEl.addEventListener('click', function (e) { if (e.target === addModalEl) addModalEl.hidden = true; });
  reschedModalEl.addEventListener('click', function (e) { if (e.target === reschedModalEl) reschedModalEl.hidden = true; });

  addFormEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = addTitleInput.value.trim();
    var date = addDateInput.value;
    var duration = parseInt(addDurationSelect.value, 10) || 50;
    if (!title) {
      addErrorEl.textContent = 'Please enter a task title.';
      addErrorEl.classList.remove('hidden');
      addTitleInput.focus();
      return;
    }
    if (!date) {
      addErrorEl.textContent = 'Please select a planned date.';
      addErrorEl.classList.remove('hidden');
      addDateInput.focus();
      return;
    }
    state.tasks.push({
      id: StudyFlow.makeId('task'),
      date: date,
      subjectId: addSubjectSelect.value,
      chapterId: null,
      title: title,
      durationMinutes: duration,
      blocksTotal: Math.max(1, Math.round(duration / 25)),
      blocksDone: 0,
      status: 'planned',
      scheduledTime: '3:00 PM',
      isSample: false
    });
    state.isSampleData = false;
    StudyFlow.saveState(state);
    addModalEl.hidden = true;
    renderPlanner();
    StudyFlow.showToast('Study task added.');
  });

  document.getElementById('btn-move-today').addEventListener('click', function () {
    moveTaskToDate(StudyFlow.getTodayISO());
  });
  document.getElementById('btn-move-tomorrow').addEventListener('click', function () {
    moveTaskToDate(StudyFlow.addDaysISO(StudyFlow.getTodayISO(), 1));
  });
  document.getElementById('reschedule-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (reschedDateInput.value) moveTaskToDate(reschedDateInput.value);
  });

  renderSubjectFilters();
  renderPlanner();
});
