document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var selectedSubjectId = state.subjects[0] ? state.subjects[0].id : null;
  var searchTerm = '';
  var editingChapterId = null;

  var tabsEl = document.getElementById('subject-tabs');
  var summaryEl = document.getElementById('subject-summary-card');
  var chaptersListEl = document.getElementById('chapters-list');
  var searchBarEl = document.getElementById('syllabus-search-bar');
  var searchInputEl = document.getElementById('chapter-search-input');

  var modalEl = document.getElementById('chapter-modal');
  var modalTitleEl = document.getElementById('chapter-modal-title');
  var chFormEl = document.getElementById('chapter-form');
  var chTitleInput = document.getElementById('ch-title-input');
  var chNotesInput = document.getElementById('ch-notes-input');
  var chMinutesInput = document.getElementById('ch-minutes-input');
  var chErrorEl = document.getElementById('chapter-form-error');

  function getSelectedSubject() {
    return StudyFlow.getSubjectById(state, selectedSubjectId) || state.subjects[0] || null;
  }

  function renderTabs() {
    if (!state.subjects.length) {
      tabsEl.innerHTML = '';
      return;
    }
    tabsEl.innerHTML = state.subjects.map(function (subj) {
      var active = subj.id === getSelectedSubject().id;
      var dLeft = Math.max(0, StudyFlow.daysUntil(subj.examDate));
      return (
        '<button type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" ' +
        'class="chip-btn ' + (active ? 'chip-btn--active' : '') + '" data-subj-tab="' + StudyFlow.escapeHtml(subj.id) + '">' +
        StudyFlow.escapeHtml(subj.name) + ' • ' + dLeft + 'd' +
        '</button>'
      );
    }).join('');
  }

  function renderSummary(subj) {
    if (!subj) {
      summaryEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No subjects found</p>' +
          '<p class="muted-text">Add a subject to start tracking syllabus chapters.</p>' +
          '<a href="../add-subjects/index.html" class="btn btn--primary btn--sm">Add subjects</a>' +
        '</div>';
      return;
    }

    var chapters = subj.chapters || [];
    var completedCount = chapters.filter(function (c) { return c.status === 'completed'; }).length;
    var totalCount = chapters.length;
    var pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
    var loggedMinutes = chapters.reduce(function (sum, c) { return sum + (c.loggedMinutes || 0); }, 0);
    var hours = Math.floor(loggedMinutes / 60);
    var mins = loggedMinutes % 60;
    var timeText = hours + 'h ' + mins + 'm';
    var dLeft = Math.max(0, StudyFlow.daysUntil(subj.examDate));

    summaryEl.innerHTML =
      '<div class="subject-overview-top">' +
        '<div>' +
          '<h3 class="section-heading">' + StudyFlow.escapeHtml(subj.name) + '</h3>' +
          '<p class="small-text">' + StudyFlow.escapeHtml(subj.code || '') + ' • Exam: ' + StudyFlow.formatDateShort(subj.examDate) + ' (' + dLeft + ' days left)</p>' +
        '</div>' +
        '<a href="../add-subjects/index.html" class="btn btn--outline btn--sm">Edit</a>' +
      '</div>' +
      '<div class="form-field">' +
        '<div class="form-label-row">' +
          '<span class="small-text">Progress Summary</span>' +
          '<span class="badge badge--primary">' + completedCount + ' of ' + totalCount + ' complete (' + pct + '%)</span>' +
        '</div>' +
        '<progress class="progress-meter progress-meter--success" value="' + completedCount + '" max="' + Math.max(1, totalCount) + '"></progress>' +
      '</div>' +
      '<div class="subject-stats-grid">' +
        '<div><p class="stat-box-value">' + timeText + '</p><p class="stat-box-label">Time Logged</p></div>' +
        '<div><p class="stat-box-value">' + completedCount + '</p><p class="stat-box-label">Completed</p></div>' +
        '<div><p class="stat-box-value">' + (totalCount - completedCount) + '</p><p class="stat-box-label">Remaining</p></div>' +
      '</div>';
  }

  function statusBadgeHtml(status) {
    if (status === 'completed') return '<span class="badge badge--success">✓ Complete</span>';
    if (status === 'in_progress') return '<span class="badge badge--primary">● In progress</span>';
    if (status === 'planned') return '<span class="badge badge--warning">📅 Planned</span>';
    return '<span class="badge badge--neutral">○ Not started</span>';
  }

  function renderChapters(subj) {
    if (!subj) {
      chaptersListEl.innerHTML = '';
      return;
    }

    var chapters = subj.chapters || [];
    var filtered = chapters.filter(function (c) {
      if (!searchTerm) return true;
      var q = searchTerm.toLowerCase();
      return c.title.toLowerCase().indexOf(q) !== -1 || (c.notes || '').toLowerCase().indexOf(q) !== -1;
    });

    document.getElementById('chapters-heading').textContent = 'Chapters & Units (' + filtered.length + ')';

    if (filtered.length === 0) {
      chaptersListEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No matching chapters</p>' +
          '<p class="muted-text">Add a chapter or clear your search filter.</p>' +
        '</div>';
      return;
    }

    chaptersListEl.innerHTML = filtered.map(function (ch, idx) {
      var isDone = ch.status === 'completed';
      var toggleLabel = isDone ? 'Mark incomplete' : 'Mark complete';
      return (
        '<article class="card chapter-card">' +
          '<div class="chapter-card__top">' +
            '<div class="chapter-title-row">' +
              '<span class="chapter-num ' + (isDone ? 'chapter-num--done' : '') + '">' + (isDone ? '✓' : (idx + 1)) + '</span>' +
              '<div>' +
                '<h4 class="section-heading">' + StudyFlow.escapeHtml(ch.title) + '</h4>' +
                (ch.notes ? '<p class="small-text">' + StudyFlow.escapeHtml(ch.notes) + '</p>' : '') +
                '<p class="small-text">Est. ' + (ch.estimatedMinutes || 50) + ' min • Logged ' + (ch.loggedMinutes || 0) + ' min</p>' +
              '</div>' +
            '</div>' +
            statusBadgeHtml(ch.status) +
          '</div>' +
          '<div class="chapter-actions">' +
            '<button type="button" class="btn ' + (isDone ? 'btn--outline' : 'btn--secondary') + ' btn--sm" data-toggle-ch="' + StudyFlow.escapeHtml(ch.id) + '">' + toggleLabel + '</button>' +
            '<button type="button" class="btn btn--primary btn--sm" data-focus-ch="' + StudyFlow.escapeHtml(ch.id) + '">▶ Start focus session</button>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-edit-ch="' + StudyFlow.escapeHtml(ch.id) + '">Edit</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderAll() {
    var subj = getSelectedSubject();
    if (subj) selectedSubjectId = subj.id;
    renderTabs();
    renderSummary(subj);
    renderChapters(subj);
  }

  function openChapterModal(chapter) {
    var subj = getSelectedSubject();
    if (!subj) {
      StudyFlow.showToast('Add a subject first before adding chapters.');
      return;
    }
    chErrorEl.classList.add('hidden');
    if (chapter) {
      editingChapterId = chapter.id;
      modalTitleEl.textContent = 'Edit Chapter';
      chTitleInput.value = chapter.title;
      chNotesInput.value = chapter.notes || '';
      chMinutesInput.value = chapter.estimatedMinutes || 50;
    } else {
      editingChapterId = null;
      modalTitleEl.textContent = 'Add Chapter';
      chTitleInput.value = '';
      chNotesInput.value = '';
      chMinutesInput.value = 50;
    }
    modalEl.hidden = false;
    chTitleInput.focus();
  }

  function closeChapterModal() {
    modalEl.hidden = true;
  }

  document.getElementById('btn-toggle-search').addEventListener('click', function () {
    var hidden = searchBarEl.classList.toggle('hidden');
    this.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    if (!hidden) searchInputEl.focus();
  });

  searchInputEl.addEventListener('input', function () {
    searchTerm = searchInputEl.value.trim();
    renderChapters(getSelectedSubject());
  });

  tabsEl.addEventListener('click', function (e) {
    var tab = e.target.closest('[data-subj-tab]');
    if (!tab) return;
    selectedSubjectId = tab.getAttribute('data-subj-tab');
    renderAll();
  });

  chaptersListEl.addEventListener('click', function (e) {
    var subj = getSelectedSubject();
    if (!subj) return;

    var toggleBtn = e.target.closest('[data-toggle-ch]');
    if (toggleBtn) {
      var chId = toggleBtn.getAttribute('data-toggle-ch');
      var ch = subj.chapters.find(function (c) { return c.id === chId; });
      if (!ch) return;
      ch.status = ch.status === 'completed' ? 'not_started' : 'completed';
      if (ch.status === 'completed' && !ch.loggedMinutes) {
        ch.loggedMinutes = ch.estimatedMinutes || 50;
      }
      state.isSampleData = false;
      StudyFlow.saveState(state);
      renderAll();
      StudyFlow.showToast(ch.status === 'completed' ? 'Chapter marked complete.' : 'Chapter reopened.');
      return;
    }

    var focusBtn = e.target.closest('[data-focus-ch]');
    if (focusBtn) {
      var focusChId = focusBtn.getAttribute('data-focus-ch');
      state.activeSessionContext = {
        mode: 'task',
        taskId: null,
        subjectId: subj.id,
        chapterId: focusChId,
        groupId: state.activeGroupId
      };
      StudyFlow.saveState(state);
      window.location.href = '../group-session/index.html';
      return;
    }

    var editBtn = e.target.closest('[data-edit-ch]');
    if (editBtn) {
      var editChId = editBtn.getAttribute('data-edit-ch');
      var editCh = subj.chapters.find(function (c) { return c.id === editChId; });
      if (editCh) openChapterModal(editCh);
    }
  });

  document.getElementById('btn-open-add-chapter').addEventListener('click', function () { openChapterModal(null); });
  document.getElementById('btn-open-add-chapter-bottom').addEventListener('click', function () { openChapterModal(null); });
  document.getElementById('btn-close-chapter-modal').addEventListener('click', closeChapterModal);
  modalEl.addEventListener('click', function (e) {
    if (e.target === modalEl) closeChapterModal();
  });

  chFormEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var subj = getSelectedSubject();
    if (!subj) return;
    var title = chTitleInput.value.trim();
    var mins = parseInt(chMinutesInput.value, 10) || 50;

    if (!title) {
      chErrorEl.textContent = 'Please enter a chapter title.';
      chErrorEl.classList.remove('hidden');
      chTitleInput.focus();
      return;
    }

    if (editingChapterId) {
      var existing = subj.chapters.find(function (c) { return c.id === editingChapterId; });
      if (existing) {
        existing.title = title;
        existing.notes = chNotesInput.value.trim();
        existing.estimatedMinutes = mins;
      }
      StudyFlow.showToast('Chapter updated.');
    } else {
      subj.chapters.push({
        id: StudyFlow.makeId('ch'),
        title: title,
        status: 'not_started',
        estimatedMinutes: mins,
        loggedMinutes: 0,
        notes: chNotesInput.value.trim()
      });
      StudyFlow.showToast('Chapter added to ' + subj.name + '.');
    }

    state.isSampleData = false;
    StudyFlow.saveState(state);
    closeChapterModal();
    renderAll();
  });

  renderAll();
});
