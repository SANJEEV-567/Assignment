document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var DIFF_HINTS = {
    1: 'Difficulty 1: Light review schedule.',
    2: 'Difficulty 2: Moderate weekly pace.',
    3: 'Difficulty 3: Balanced core study blocks.',
    4: 'Difficulty 4: Needs extra review and frequent practice sessions.',
    5: 'Difficulty 5: Highest priority for earlier and more frequent sessions.'
  };
  var COLORS = ['indigo', 'teal', 'amber'];

  var editingId = null;
  var selectedDiff = 4;

  var form = document.getElementById('subject-form');
  var nameInput = document.getElementById('subj-name');
  var dateInput = document.getElementById('subj-date');
  var daysLeftBadge = document.getElementById('subj-days-left');
  var countInput = document.getElementById('subj-chapters-count');
  var chapterNamesInput = document.getElementById('subj-chapter-names');
  var errorBox = document.getElementById('subject-form-error');
  var formHeading = document.getElementById('subject-form-heading');
  var modeBadge = document.getElementById('form-mode-badge');
  var saveBtn = document.getElementById('btn-save-subject');
  var cancelBtn = document.getElementById('btn-cancel-edit');
  var diffButtons = document.querySelectorAll('.diff-btn');
  var diffSelectedLabel = document.getElementById('diff-selected-label');
  var diffHint = document.getElementById('diff-hint');
  var subjectsListEl = document.getElementById('subjects-list');

  function setDefaultDate() {
    dateInput.value = StudyFlow.addDaysISO(StudyFlow.getTodayISO(), 21);
    updateDaysLeftBadge();
  }

  function updateDaysLeftBadge() {
    if (!dateInput.value) {
      daysLeftBadge.textContent = 'Pick date';
      return;
    }
    var diff = StudyFlow.daysUntil(dateInput.value);
    daysLeftBadge.textContent = diff >= 0 ? diff + ' days left' : 'Past date';
  }

  function setDifficulty(level) {
    selectedDiff = Number(level);
    diffButtons.forEach(function (btn) {
      var active = Number(btn.getAttribute('data-diff')) === selectedDiff;
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    diffSelectedLabel.textContent = 'Level ' + selectedDiff + ' selected';
    diffHint.textContent = DIFF_HINTS[selectedDiff] || '';
  }

  function resetForm() {
    editingId = null;
    nameInput.value = '';
    setDefaultDate();
    setDifficulty(4);
    countInput.value = 6;
    chapterNamesInput.value = '';
    formHeading.textContent = 'New Subject Details';
    modeBadge.textContent = 'New entry';
    saveBtn.textContent = '+ Add subject';
    cancelBtn.classList.add('hidden');
    errorBox.classList.add('hidden');
  }

  function buildChaptersFromInput(count, rawNames, existingChapters) {
    var names = rawNames
      .split(',')
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    var finalCount = names.length > 0 ? Math.max(count, names.length) : count;
    var chapters = [];
    for (var i = 0; i < finalCount; i++) {
      var prev = existingChapters && existingChapters[i];
      var title = names[i] || (prev && prev.title) || ('Chapter ' + (i + 1));
      chapters.push({
        id: (prev && prev.id) || StudyFlow.makeId('ch'),
        title: title,
        status: (prev && prev.status) || 'not_started',
        estimatedMinutes: (prev && prev.estimatedMinutes) || 50,
        loggedMinutes: (prev && prev.loggedMinutes) || 0,
        notes: (prev && prev.notes) || ''
      });
    }
    return chapters;
  }

  function renderSubjects() {
    var subjects = state.subjects || [];
    document.getElementById('subjects-count-badge').textContent = String(subjects.length);

    var totalChapters = subjects.reduce(function (sum, s) {
      return sum + (s.chapters ? s.chapters.length : 0);
    }, 0);
    document.getElementById('workload-summary-text').textContent =
      totalChapters + ' chapters across ' + subjects.length + ' subject' + (subjects.length === 1 ? '' : 's');

    if (subjects.length === 0) {
      subjectsListEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No subjects added yet</p>' +
          '<p class="muted-text">Add at least one subject above to generate your study plan.</p>' +
        '</div>';
      return;
    }

    subjectsListEl.innerHTML = subjects.map(function (subj) {
      var days = StudyFlow.daysUntil(subj.examDate);
      var daysText = days >= 0 ? days + ' days left' : 'Exam passed';
      var chCount = subj.chapters ? subj.chapters.length : 0;
      var estBlocks = chCount * Math.max(2, subj.difficulty || 3);
      var priorityBadge = subj.difficulty >= 5
        ? '<span class="badge badge--warning">Challenging</span>'
        : (subj.difficulty >= 4 ? '<span class="badge badge--danger">Priority</span>' : '');
      var sampleBadge = subj.isSample ? '<span class="badge badge--neutral">Sample data</span>' : '';
      var colorClass = subj.color === 'teal' ? 'subject-card--teal' : (subj.color === 'amber' ? 'subject-card--amber' : '');

      return (
        '<article class="card subject-card ' + colorClass + '">' +
          '<div class="subject-card__top">' +
            '<div class="subject-card__title-group">' +
              '<h4 class="section-heading">' + StudyFlow.escapeHtml(subj.name) + '</h4>' +
              priorityBadge +
              sampleBadge +
            '</div>' +
            '<span class="badge badge--primary">' + subj.difficulty + '/5</span>' +
          '</div>' +
          '<div class="subject-card__meta">' +
            '<span>Exam: ' + StudyFlow.formatDateShort(subj.examDate) + ' (' + daysText + ')</span>' +
            '<span>• ' + chCount + ' chapters</span>' +
          '</div>' +
          '<div class="subject-card__footer">' +
            '<span class="small-text">Est. ' + estBlocks + ' study blocks</span>' +
            '<div class="subject-card__actions">' +
              '<button type="button" class="btn btn--outline btn--sm" data-edit-id="' + StudyFlow.escapeHtml(subj.id) + '">Edit</button>' +
              '<button type="button" class="btn btn--danger btn--sm" data-remove-id="' + StudyFlow.escapeHtml(subj.id) + '">Remove</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  diffButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setDifficulty(btn.getAttribute('data-diff'));
    });
  });

  dateInput.addEventListener('change', updateDaysLeftBadge);

  document.getElementById('btn-ch-minus').addEventListener('click', function () {
    var val = Math.max(1, (parseInt(countInput.value, 10) || 1) - 1);
    countInput.value = val;
  });

  document.getElementById('btn-ch-plus').addEventListener('click', function () {
    var val = Math.min(30, (parseInt(countInput.value, 10) || 1) + 1);
    countInput.value = val;
  });

  cancelBtn.addEventListener('click', resetForm);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameInput.value.trim();
    var examDate = dateInput.value;
    var count = parseInt(countInput.value, 10);

    if (!name) {
      errorBox.textContent = 'Please enter a subject name.';
      errorBox.classList.remove('hidden');
      nameInput.focus();
      return;
    }
    if (!examDate) {
      errorBox.textContent = 'Please choose an exam date.';
      errorBox.classList.remove('hidden');
      dateInput.focus();
      return;
    }
    if (!count || count < 1 || count > 30) {
      errorBox.textContent = 'Chapter count must be between 1 and 30.';
      errorBox.classList.remove('hidden');
      countInput.focus();
      return;
    }

    errorBox.classList.add('hidden');
    state.isSampleData = false;

    if (editingId) {
      var target = StudyFlow.getSubjectById(state, editingId);
      if (target) {
        target.name = name;
        target.examDate = examDate;
        target.difficulty = selectedDiff;
        target.isSample = false;
        target.chapters = buildChaptersFromInput(count, chapterNamesInput.value, target.chapters);
        StudyFlow.showToast('Updated "' + name + '".');
      }
    } else {
      var newSubject = {
        id: StudyFlow.makeId('subj'),
        name: name,
        code: name.slice(0, 4).toUpperCase() + '-' + (100 + state.subjects.length),
        examDate: examDate,
        difficulty: selectedDiff,
        color: COLORS[state.subjects.length % COLORS.length],
        isSample: false,
        chapters: buildChaptersFromInput(count, chapterNamesInput.value, [])
      };
      state.subjects.unshift(newSubject);
      StudyFlow.showToast('Added "' + name + '".');
    }

    StudyFlow.saveState(state);
    resetForm();
    renderSubjects();
  });

  subjectsListEl.addEventListener('click', function (e) {
    var editBtn = e.target.closest('[data-edit-id]');
    if (editBtn) {
      var subj = StudyFlow.getSubjectById(state, editBtn.getAttribute('data-edit-id'));
      if (!subj) return;
      editingId = subj.id;
      nameInput.value = subj.name;
      dateInput.value = subj.examDate;
      updateDaysLeftBadge();
      setDifficulty(subj.difficulty || 3);
      countInput.value = (subj.chapters || []).length || 1;
      chapterNamesInput.value = (subj.chapters || []).map(function (c) { return c.title; }).join(', ');
      formHeading.textContent = 'Edit Subject';
      modeBadge.textContent = 'Editing';
      saveBtn.textContent = 'Save changes';
      cancelBtn.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    var removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      var id = removeBtn.getAttribute('data-remove-id');
      state.subjects = state.subjects.filter(function (s) { return s.id !== id; });
      state.tasks = (state.tasks || []).filter(function (t) { return t.subjectId !== id; });
      state.isSampleData = false;
      StudyFlow.saveState(state);
      if (editingId === id) resetForm();
      renderSubjects();
      StudyFlow.showToast('Subject removed.');
    }
  });

  document.getElementById('btn-build-plan').addEventListener('click', function () {
    if (!state.subjects || state.subjects.length === 0) {
      errorBox.textContent = 'Please add at least one subject before building your plan.';
      errorBox.classList.remove('hidden');
      nameInput.focus();
      return;
    }
    StudyFlow.generateSchedule(state);
    window.location.href = '../review-plan/index.html';
  });

  setDefaultDate();
  setDifficulty(4);
  renderSubjects();
});
