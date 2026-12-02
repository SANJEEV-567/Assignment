/**
 * StudyFlow Planning Engine & Pages Controller
 * Handles: setup.html, subjects.html, review-plan.html, syllabus.html, planner.html
 */
(function () {
  const S = window.StudyFlowStorage;
  const N = window.StudyFlowNav;

  const DIFFICULTY_INFO = {
    1: 'Difficulty 1: Light review needed. Scheduled with standard spacing.',
    2: 'Difficulty 2: Comfortable pace with occasional review blocks.',
    3: 'Difficulty 3: Balanced focus and practice sessions.',
    4: 'Difficulty 4: Needs more review time and earlier priority blocks.',
    5: 'Difficulty 5: High complexity. Prioritized with extra focus blocks.'
  };

  const SUBJECT_COLORS = ['purple', 'teal', 'amber', 'danger'];

  function formatDurationLabel(mins) {
    if (mins < 60) return mins + ' min';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? h + 'h ' + m + 'm' : h + 'h';
  }

  function getStatusMeta(status) {
    switch (status) {
      case 'completed':
      case 'complete':
        return { label: 'Complete', pill: 'pill--teal' };
      case 'in_progress':
        return { label: 'In progress', pill: 'pill--purple' };
      case 'missed':
        return { label: 'Missed', pill: 'pill--danger' };
      case 'planned':
      case 'scheduled':
        return { label: 'Scheduled', pill: 'pill--neutral' };
      default:
        return { label: 'Not started', pill: 'pill--neutral' };
    }
  }

  function getAccentClass(color) {
    if (color === 'teal') return 'card--accent-teal';
    if (color === 'amber') return 'card--accent-amber';
    if (color === 'danger') return 'card--accent-danger';
    return 'card--accent-purple';
  }

  function getChipClass(color) {
    if (color === 'teal') return 'pill--teal';
    if (color === 'amber') return 'pill--amber';
    if (color === 'danger') return 'pill--danger';
    return 'pill--purple';
  }

  /**
   * Generate a suggested day-by-day study plan from subjects & preferences.
   * Keeps completed tasks intact and schedules incomplete chapters into available days.
   */
  function generateSuggestedPlan(data, rotateOffset) {
    const prefs = data.preferences || {};
    const studyDays = prefs.studyDays && prefs.studyDays.length ? prefs.studyDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const focusMins = Number(prefs.focusMinutes) || 25;
    const dailyMinutesCap = Math.max(focusMins, Math.round((Number(prefs.dailyHours) || 2) * 60));
    const sessionsPerDay = Math.max(1, Math.floor(dailyMinutesCap / focusMins));

    const completedTasks = (data.tasks || []).filter(function (t) {
      return t.status === 'completed';
    });

    // Build priority queue of incomplete chapters
    const queue = [];
    (data.subjects || []).forEach(function (sub) {
      const daysLeft = Math.max(1, S.daysUntil(sub.examDate));
      // Priority score: closer exam + higher difficulty => higher weight
      const priorityScore = (sub.difficulty || 3) * 18 + Math.max(0, 90 - daysLeft);
      (sub.chapters || []).forEach(function (ch, idx) {
        if (ch.status !== 'complete') {
          queue.push({
            subject: sub,
            chapter: ch,
            priorityScore: priorityScore - idx * 2
          });
        }
      });
    });

    queue.sort(function (a, b) {
      return b.priorityScore - a.priorityScore;
    });

    if (rotateOffset && queue.length > 1) {
      const shift = rotateOffset % queue.length;
      const head = queue.splice(0, shift);
      queue.push.apply(queue, head);
    }

    const generated = [];
    const today = S.todayISO();
    let dayOffset = 0;
    let qIdx = 0;
    const timeSlots = ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM', '06:30 PM', '08:00 PM'];

    // Spread up to 14 days out
    while (qIdx < queue.length && dayOffset < 21) {
      const dateISO = S.addDaysISO(today, dayOffset);
      const dayKey = S.getDayKey(dateISO);
      if (studyDays.indexOf(dayKey) !== -1) {
        for (let slot = 0; slot < sessionsPerDay && qIdx < queue.length; slot++) {
          const item = queue[qIdx++];
          const estBlocks = Math.max(1, Math.round((item.chapter.estimatedMinutes || focusMins) / focusMins));
          generated.push({
            id: S.createId('tsk'),
            subjectId: item.subject.id,
            chapterId: item.chapter.id,
            title: item.chapter.title,
            date: dateISO,
            timeSlot: timeSlots[slot % timeSlots.length],
            durationMinutes: focusMins,
            blocksTotal: estBlocks,
            blocksCompleted: 0,
            status: 'scheduled'
          });
          item.chapter.scheduledDate = dateISO;
          if (item.chapter.status === 'not_started') {
            item.chapter.status = 'planned';
          }
        }
      }
      dayOffset++;
    }

    data.tasks = completedTasks.concat(generated);
    S.save(data);
    return generated;
  }

  /* =========================================================
   * 1. SETUP PAGE (pages/setup.html)
   * ========================================================= */
  function initSetupPage() {
    const data = S.load();
    const prefs = data.preferences;
    const state = {
      studyDays: (prefs.studyDays || []).slice(),
      dailyHours: Number(prefs.dailyHours) || 2.0,
      focusMinutes: Number(prefs.focusMinutes) || 25,
      breakMinutes: Number(prefs.breakMinutes) || 5
    };

    const dayButtons = document.querySelectorAll('[data-day]');
    const hourButtons = document.querySelectorAll('[data-hours]');
    const cycleButtons = document.querySelectorAll('[data-cycle]');
    const hintEl = document.getElementById('setup-hours-hint');
    const errorEl = document.getElementById('setup-error');
    const form = document.getElementById('setup-form');

    function syncUI() {
      dayButtons.forEach(function (btn) {
        const day = btn.getAttribute('data-day');
        const active = state.studyDays.indexOf(day) !== -1;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      hourButtons.forEach(function (btn) {
        const hrs = Number(btn.getAttribute('data-hours'));
        const active = hrs === state.dailyHours;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      cycleButtons.forEach(function (btn) {
        const focus = Number(btn.getAttribute('data-focus'));
        const active = focus === state.focusMinutes;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-checked', String(active));
      });

      if (hintEl) {
        const blockTotal = state.focusMinutes + state.breakMinutes;
        const sessions = Math.max(1, Math.floor((state.dailyHours * 60) / blockTotal));
        hintEl.textContent =
          'E.g., ' +
          state.dailyHours.toFixed(1) +
          ' hours allows about ' +
          sessions +
          ' ' +
          state.focusMinutes +
          '-minute focus sessions with ' +
          state.breakMinutes +
          '-minute breaks.';
      }
    }

    dayButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const day = btn.getAttribute('data-day');
        const idx = state.studyDays.indexOf(day);
        if (idx === -1) {
          state.studyDays.push(day);
        } else {
          state.studyDays.splice(idx, 1);
        }
        errorEl.textContent = '';
        syncUI();
      });
    });

    hourButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.dailyHours = Number(btn.getAttribute('data-hours'));
        errorEl.textContent = '';
        syncUI();
      });
    });

    cycleButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.focusMinutes = Number(btn.getAttribute('data-focus'));
        state.breakMinutes = Number(btn.getAttribute('data-break'));
        errorEl.textContent = '';
        syncUI();
      });
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.studyDays.length) {
          errorEl.textContent = 'Please select at least one available study day.';
          dayButtons[0].focus();
          return;
        }
        if (!state.dailyHours || state.dailyHours <= 0) {
          errorEl.textContent = 'Please choose your daily study time.';
          return;
        }
        // Keep canonical day ordering
        state.studyDays.sort(function (a, b) {
          return S.DAY_ORDER.indexOf(a) - S.DAY_ORDER.indexOf(b);
        });
        data.preferences = state;
        S.save(data);
        window.location.href = 'subjects.html';
      });
    }

    syncUI();
  }

  /* =========================================================
   * 2. SUBJECTS PAGE (pages/subjects.html)
   * ========================================================= */
  function initSubjectsPage() {
    const data = S.load();
    let editingId = null;
    let selectedDiff = 4;
    let chapterCount = 6;

    const form = document.getElementById('subject-form');
    const nameInput = document.getElementById('sub-name');
    const dateInput = document.getElementById('sub-date');
    const chaptersTextInput = document.getElementById('sub-chapters-text');
    const countLabel = document.getElementById('sub-chapter-count-label');
    const daysPill = document.getElementById('sub-days-left-pill');
    const diffTip = document.getElementById('sub-diff-tip');
    const diffLabel = document.getElementById('sub-diff-label');
    const errorEl = document.getElementById('subject-form-error');
    const submitBtn = document.getElementById('subject-submit-btn');
    const cancelEditBtn = document.getElementById('subject-cancel-edit');
    const listEl = document.getElementById('subjects-list');
    const countBadge = document.getElementById('subjects-count-badge');
    const workloadSummary = document.getElementById('workload-summary');
    const buildPlanBtn = document.getElementById('build-plan-btn');

    // Default exam date 28 days out
    if (dateInput && !dateInput.value) {
      dateInput.value = S.addDaysISO(S.todayISO(), 28);
    }

    function updateDaysBadge() {
      if (!dateInput || !daysPill) return;
      if (!dateInput.value) {
        daysPill.textContent = 'Select date';
        return;
      }
      const d = S.daysUntil(dateInput.value);
      daysPill.textContent = d >= 0 ? d + ' days left' : 'Past date';
    }

    function syncFormControls() {
      document.querySelectorAll('[data-diff]').forEach(function (btn) {
        const val = Number(btn.getAttribute('data-diff'));
        const active = val === selectedDiff;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (diffLabel) diffLabel.textContent = 'Level ' + selectedDiff + ' selected';
      if (diffTip) diffTip.textContent = DIFFICULTY_INFO[selectedDiff] || '';
      if (countLabel) countLabel.textContent = chapterCount + (chapterCount === 1 ? ' chapter' : ' chapters');
      updateDaysBadge();
    }

    function resetDraft() {
      editingId = null;
      nameInput.value = '';
      dateInput.value = S.addDaysISO(S.todayISO(), 28);
      if (chaptersTextInput) chaptersTextInput.value = '';
      selectedDiff = 4;
      chapterCount = 6;
      submitBtn.textContent = '+ Add subject';
      if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
      errorEl.textContent = '';
      syncFormControls();
    }

    function renderSubjectsList() {
      const subjects = data.subjects || [];
      if (countBadge) countBadge.textContent = String(subjects.length);

      let totalChapters = 0;
      subjects.forEach(function (s) {
        totalChapters += (s.chapters || []).length;
      });
      if (workloadSummary) {
        workloadSummary.textContent = subjects.length
          ? totalChapters + ' chapters across ' + subjects.length + ' subject' + (subjects.length === 1 ? '' : 's')
          : 'Add at least 1 subject above to generate a plan.';
      }

      if (!subjects.length) {
        listEl.innerHTML =
          '<div class="card card--subtle"><p class="text-secondary mb-0">No subjects added yet. Use the form to add your first exam subject.</p></div>';
        return;
      }

      listEl.innerHTML = subjects
        .map(function (sub) {
          const left = S.daysUntil(sub.examDate);
          const chCount = (sub.chapters || []).length;
          const estBlocks = chCount * Math.max(1, Math.ceil((sub.difficulty || 3) / 2));
          let badge = '<span class="pill pill--teal">On track</span>';
          if (sub.difficulty >= 5) {
            badge = '<span class="pill pill--danger">Challenging</span>';
          } else if (left <= 30 || sub.difficulty === 4) {
            badge = '<span class="pill pill--amber">Priority</span>';
          }
          return (
            '<article class="card ' + getAccentClass(sub.color) + '">' +
              '<div class="row-between mb-1">' +
                '<div class="row-wrap">' +
                  '<h3 class="mb-0">' + N.escapeHtml(sub.name) + '</h3>' +
                  badge +
                '</div>' +
                '<span class="pill pill--neutral">' + sub.difficulty + '/5 difficulty</span>' +
              '</div>' +
              '<p class="text-sm text-secondary mb-2">' +
                'Exam: <strong>' + N.escapeHtml(S.formatDateShort(sub.examDate)) + '</strong> (' +
                (left >= 0 ? left + ' days left' : 'past') + ') &bull; ' +
                chCount + ' chapters &bull; Est. ' + estBlocks + ' study blocks' +
              '</p>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn--soft btn--sm" data-edit-sub="' + sub.id + '">Edit</button>' +
                '<button type="button" class="btn btn--danger-outline btn--sm" data-remove-sub="' + sub.id + '">Remove</button>' +
              '</div>' +
            '</article>'
          );
        })
        .join('');

      listEl.querySelectorAll('[data-edit-sub]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-edit-sub');
          const sub = S.getSubjectById(data, id);
          if (!sub) return;
          editingId = sub.id;
          nameInput.value = sub.name;
          dateInput.value = sub.examDate;
          selectedDiff = sub.difficulty || 3;
          chapterCount = (sub.chapters || []).length || 1;
          if (chaptersTextInput) {
            chaptersTextInput.value = (sub.chapters || [])
              .map(function (c) { return c.title; })
              .join(', ');
          }
          submitBtn.textContent = 'Save subject changes';
          if (cancelEditBtn) cancelEditBtn.classList.remove('hidden');
          errorEl.textContent = '';
          syncFormControls();
          nameInput.focus();
        });
      });

      listEl.querySelectorAll('[data-remove-sub]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-remove-sub');
          data.subjects = data.subjects.filter(function (s) { return s.id !== id; });
          data.tasks = (data.tasks || []).filter(function (t) { return t.subjectId !== id; });
          S.save(data);
          if (editingId === id) resetDraft();
          renderSubjectsList();
          N.showToast('Subject removed.');
        });
      });
    }

    document.querySelectorAll('[data-diff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedDiff = Number(btn.getAttribute('data-diff'));
        syncFormControls();
      });
    });

    const minusBtn = document.getElementById('sub-ch-minus');
    const plusBtn = document.getElementById('sub-ch-plus');
    if (minusBtn) {
      minusBtn.addEventListener('click', function () {
        if (chapterCount > 1) chapterCount--;
        syncFormControls();
      });
    }
    if (plusBtn) {
      plusBtn.addEventListener('click', function () {
        if (chapterCount < 30) chapterCount++;
        syncFormControls();
      });
    }
    if (dateInput) dateInput.addEventListener('change', updateDaysBadge);
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetDraft);

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = (nameInput.value || '').trim();
        const examDate = dateInput.value;
        if (!name) {
          errorEl.textContent = 'Please enter a subject name.';
          nameInput.focus();
          return;
        }
        if (!examDate) {
          errorEl.textContent = 'Please choose an exam date.';
          dateInput.focus();
          return;
        }

        const focusMins = (data.preferences && data.preferences.focusMinutes) || 25;
        const customTitles = chaptersTextInput && chaptersTextInput.value.trim()
          ? chaptersTextInput.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
          : [];
        const finalCount = customTitles.length ? customTitles.length : chapterCount;

        if (editingId) {
          const existing = S.getSubjectById(data, editingId);
          if (existing) {
            existing.name = name;
            existing.examDate = examDate;
            existing.difficulty = selectedDiff;
            const nextChapters = [];
            for (let i = 0; i < finalCount; i++) {
              const prev = existing.chapters[i];
              nextChapters.push({
                id: prev ? prev.id : S.createId('ch'),
                title: customTitles[i] || (prev ? prev.title : 'Chapter ' + (i + 1)),
                notes: prev ? prev.notes : '',
                estimatedMinutes: prev ? prev.estimatedMinutes : focusMins,
                minutesSpent: prev ? prev.minutesSpent : 0,
                status: prev ? prev.status : 'not_started',
                scheduledDate: prev ? prev.scheduledDate : null
              });
            }
            existing.chapters = nextChapters;
            N.showToast('Updated ' + name + '.');
          }
        } else {
          const color = SUBJECT_COLORS[data.subjects.length % SUBJECT_COLORS.length];
          const chapters = [];
          for (let i = 0; i < finalCount; i++) {
            chapters.push({
              id: S.createId('ch'),
              title: customTitles[i] || 'Chapter ' + (i + 1),
              notes: '',
              estimatedMinutes: focusMins,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: null
            });
          }
          data.subjects.push({
            id: S.createId('sub'),
            name: name,
            code: name.slice(0, 4).toUpperCase(),
            color: color,
            examDate: examDate,
            difficulty: selectedDiff,
            chapters: chapters
          });
          N.showToast('Added ' + name + '.');
        }

        data.meta.isSampleMode = false;
        S.save(data);
        resetDraft();
        renderSubjectsList();
      });
    }

    if (buildPlanBtn) {
      buildPlanBtn.addEventListener('click', function () {
        if (!data.subjects.length) {
          errorEl.textContent = 'Please add at least one subject before building your plan.';
          nameInput.focus();
          return;
        }
        generateSuggestedPlan(data, 0);
        window.location.href = 'review-plan.html';
      });
    }

    syncFormControls();
    renderSubjectsList();
  }

  /* =========================================================
   * 3. REVIEW PLAN PAGE (pages/review-plan.html)
   * ========================================================= */
  function initReviewPlanPage() {
    const data = S.load();
    let regenCount = 0;

    if (!data.tasks.length && data.subjects.length) {
      generateSuggestedPlan(data, 0);
    }

    const totalHoursEl = document.getElementById('review-total-hours');
    const insightEl = document.getElementById('review-priority-insight');
    const daysContainer = document.getElementById('review-days-container');
    const regenBtn = document.getElementById('review-regenerate-btn');

    function render() {
      const upcoming = (data.tasks || []).filter(function (t) {
        return t.status !== 'completed';
      });
      const totalMins = upcoming.reduce(function (sum, t) {
        return sum + (t.durationMinutes || 25);
      }, 0);
      const hoursStr = (totalMins / 60).toFixed(1).replace(/\.0$/, '');

      if (totalHoursEl) {
        totalHoursEl.textContent =
          hoursStr +
          ' hours suggested across ' +
          data.subjects.length +
          ' subject' +
          (data.subjects.length === 1 ? '' : 's');
      }

      if (insightEl) {
        if (data.subjects.length) {
          const sorted = data.subjects.slice().sort(function (a, b) {
            return S.daysUntil(a.examDate) - S.daysUntil(b.examDate);
          });
          const top = sorted[0];
          const left = S.daysUntil(top.examDate);
          insightEl.textContent =
            top.name +
            ' prioritized first: Exam in ' +
            Math.max(0, left) +
            ' days with difficulty ' +
            top.difficulty +
            '/5.';
        } else {
          insightEl.textContent = 'Add subjects to see priority exam scheduling insights.';
        }
      }

      if (!upcoming.length) {
        daysContainer.innerHTML =
          '<div class="card"><p class="text-secondary mb-2">No upcoming tasks in your plan yet.</p>' +
          '<a href="subjects.html" class="btn btn--primary">Add subjects</a></div>';
        return;
      }

      // Group by date
      const groups = {};
      upcoming.forEach(function (t) {
        if (!groups[t.date]) groups[t.date] = [];
        groups[t.date].push(t);
      });

      const dates = Object.keys(groups).sort();
      daysContainer.innerHTML = dates
        .map(function (dateISO) {
          const list = groups[dateISO];
          const dayTotal = list.reduce(function (s, t) { return s + (t.durationMinutes || 25); }, 0);
          const isToday = dateISO === S.todayISO();
          return (
            '<section class="card">' +
              '<div class="row-between mb-2">' +
                '<div class="row-wrap">' +
                  '<span class="pill ' + (isToday ? 'pill--purple' : 'pill--neutral') + '">' + (isToday ? 'Today' : 'Upcoming') + '</span>' +
                  '<h3 class="mb-0">' + N.escapeHtml(S.formatDateLong(dateISO)) + '</h3>' +
                '</div>' +
                '<span class="text-sm text-muted fw-600">' + formatDurationLabel(dayTotal) + ' total</span>' +
              '</div>' +
              '<div class="stack">' +
                list.map(function (t) {
                  const sub = S.getSubjectById(data, t.subjectId);
                  const subName = sub ? sub.name : 'General';
                  const color = sub ? sub.color : 'purple';
                  return (
                    '<div class="card card--subtle ' + getAccentClass(color) + '" style="padding:0.85rem 1rem;">' +
                      '<div class="row-between">' +
                        '<div>' +
                          '<div class="text-xs fw-700 text-primary">' + N.escapeHtml(subName.toUpperCase()) + '</div>' +
                          '<div class="fw-600">' + N.escapeHtml(t.title) + '</div>' +
                        '</div>' +
                        '<span class="pill pill--neutral">' + t.durationMinutes + ' min</span>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</section>'
          );
        })
        .join('');
    }

    if (regenBtn) {
      regenBtn.addEventListener('click', function () {
        regenCount++;
        generateSuggestedPlan(data, regenCount);
        render();
        N.showToast('Suggested plan regenerated based on your preferences.');
      });
    }

    render();
  }

  /* =========================================================
   * 4. EXAM SYLLABUS PAGE (pages/syllabus.html)
   * ========================================================= */
  function initSyllabusPage() {
    const data = S.load();
    let activeSubjectId = data.subjects[0] ? data.subjects[0].id : null;

    const tabsEl = document.getElementById('syllabus-subject-tabs');
    const summaryEl = document.getElementById('syllabus-subject-summary');
    const chaptersEl = document.getElementById('syllabus-chapters-list');
    const modal = document.getElementById('chapter-modal');
    const modalTitle = document.getElementById('chapter-modal-title');
    const chapterForm = document.getElementById('chapter-form');
    const chIdInput = document.getElementById('ch-id-input');
    const chTitleInput = document.getElementById('ch-title-input');
    const chNotesInput = document.getElementById('ch-notes-input');
    const chMinsInput = document.getElementById('ch-mins-input');
    const chStatusInput = document.getElementById('ch-status-input');
    const chError = document.getElementById('ch-form-error');

    function openChapterModal(chapter) {
      chError.textContent = '';
      if (chapter) {
        modalTitle.textContent = 'Edit chapter';
        chIdInput.value = chapter.id;
        chTitleInput.value = chapter.title;
        chNotesInput.value = chapter.notes || '';
        chMinsInput.value = chapter.estimatedMinutes || 50;
        chStatusInput.value = chapter.status || 'not_started';
      } else {
        modalTitle.textContent = 'Add chapter or unit';
        chIdInput.value = '';
        chTitleInput.value = '';
        chNotesInput.value = '';
        chMinsInput.value = (data.preferences && data.preferences.focusMinutes) || 50;
        chStatusInput.value = 'not_started';
      }
      modal.classList.add('is-open');
      chTitleInput.focus();
    }

    function closeChapterModal() {
      modal.classList.remove('is-open');
    }

    function startFocusForChapter(subject, chapter) {
      let existing = (data.tasks || []).find(function (t) {
        return t.chapterId === chapter.id && t.status !== 'completed';
      });
      if (!existing) {
        existing = {
          id: S.createId('tsk'),
          subjectId: subject.id,
          chapterId: chapter.id,
          title: chapter.title,
          date: S.todayISO(),
          timeSlot: 'Today',
          durationMinutes: (data.preferences && data.preferences.focusMinutes) || 25,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'in_progress'
        };
        data.tasks.push(existing);
      }
      data.timerState.activeTaskId = existing.id;
      S.save(data);
      window.location.href = 'group-session.html?taskId=' + encodeURIComponent(existing.id);
    }

    function render() {
      const subjects = data.subjects || [];
      if (!subjects.length) {
        tabsEl.innerHTML = '';
        summaryEl.innerHTML =
          '<div class="card"><p class="text-secondary">No subjects found. Add your exam subjects to build your syllabus.</p>' +
          '<a href="subjects.html" class="btn btn--primary">Add subjects</a></div>';
        chaptersEl.innerHTML = '';
        return;
      }

      if (!S.getSubjectById(data, activeSubjectId)) {
        activeSubjectId = subjects[0].id;
      }
      const subject = S.getSubjectById(data, activeSubjectId);

      tabsEl.innerHTML = subjects
        .map(function (s) {
          const left = S.daysUntil(s.examDate);
          const active = s.id === activeSubjectId ? ' is-active' : '';
          return (
            '<button type="button" class="filter-chip' + active + '" data-select-sub="' + s.id + '">' +
              N.escapeHtml(s.name) + ' &bull; ' + Math.max(0, left) + 'd left' +
            '</button>'
          );
        })
        .join('');

      tabsEl.querySelectorAll('[data-select-sub]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeSubjectId = btn.getAttribute('data-select-sub');
          render();
        });
      });

      const chapters = subject.chapters || [];
      const completeCount = chapters.filter(function (c) { return c.status === 'complete'; }).length;
      const pct = chapters.length ? Math.round((completeCount / chapters.length) * 100) : 0;
      const totalSpent = chapters.reduce(function (sum, c) { return sum + (c.minutesSpent || 0); }, 0);
      const daysLeft = S.daysUntil(subject.examDate);

      summaryEl.innerHTML =
        '<div class="card ' + getAccentClass(subject.color) + '">' +
          '<div class="row-between mb-1">' +
            '<div>' +
              '<span class="pill ' + getChipClass(subject.color) + '">' + N.escapeHtml(subject.code || 'EXAM') + '</span>' +
              '<h2 class="mt-1 mb-0">' + N.escapeHtml(subject.name) + '</h2>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<a href="subjects.html" class="btn btn--outline btn--sm">Edit subject</a>' +
            '</div>' +
          '</div>' +
          '<p class="text-sm text-secondary mb-2">Exam date: <strong>' + N.escapeHtml(S.formatDateShort(subject.examDate)) + '</strong> (' + Math.max(0, daysLeft) + ' days left) &bull; Difficulty ' + subject.difficulty + '/5</p>' +
          '<div class="row-between text-sm fw-600 mb-1">' +
            '<span>Progress Summary</span>' +
            '<span class="text-primary">' + completeCount + ' of ' + chapters.length + ' complete (' + pct + '%)</span>' +
          '</div>' +
          '<div class="progress-track mb-2"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
          '<div class="kpi-grid">' +
            '<div class="card card--subtle" style="padding:0.75rem;"><div class="text-xs text-muted">Time invested</div><div class="fw-700">' + formatDurationLabel(totalSpent) + '</div></div>' +
            '<div class="card card--subtle" style="padding:0.75rem;"><div class="text-xs text-muted">Remaining</div><div class="fw-700">' + (chapters.length - completeCount) + ' chapters</div></div>' +
          '</div>' +
        '</div>';

      if (!chapters.length) {
        chaptersEl.innerHTML =
          '<div class="card card--subtle"><p class="text-secondary mb-0">No chapters in this subject yet. Click "+ Add chapter" to add one.</p></div>';
      } else {
        chaptersEl.innerHTML = chapters
          .map(function (ch, idx) {
            const st = getStatusMeta(ch.status);
            const isDone = ch.status === 'complete';
            return (
              '<article class="card">' +
                '<div class="row-between mb-1">' +
                  '<div class="row-wrap">' +
                    '<span class="pill pill--neutral">' + (idx + 1) + '</span>' +
                    '<h3 class="mb-0">' + N.escapeHtml(ch.title) + '</h3>' +
                  '</div>' +
                  '<span class="pill ' + st.pill + '">' + st.label + '</span>' +
                '</div>' +
                (ch.notes ? '<p class="text-sm text-secondary mb-2">' + N.escapeHtml(ch.notes) + '</p>' : '') +
                '<div class="row-between">' +
                  '<span class="text-xs text-muted">Est. ' + (ch.estimatedMinutes || 50) + ' min &bull; Spent ' + (ch.minutesSpent || 0) + ' min</span>' +
                  '<div class="row-wrap">' +
                    '<button type="button" class="btn btn--sm ' + (isDone ? 'btn--outline' : 'btn--soft') + '" data-toggle-ch="' + ch.id + '">' +
                      (isDone ? 'Reopen' : 'Mark complete') +
                    '</button>' +
                    '<button type="button" class="btn btn--outline btn--sm" data-edit-ch="' + ch.id + '">Edit</button>' +
                    (!isDone ? '<button type="button" class="btn btn--primary btn--sm" data-focus-ch="' + ch.id + '">Start focus</button>' : '') +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          })
          .join('');
      }

      chaptersEl.querySelectorAll('[data-toggle-ch]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const ch = S.getChapterById(subject, btn.getAttribute('data-toggle-ch'));
          if (!ch) return;
          ch.status = ch.status === 'complete' ? 'in_progress' : 'complete';
          // Sync matching task status
          (data.tasks || []).forEach(function (t) {
            if (t.chapterId === ch.id) {
              t.status = ch.status === 'complete' ? 'completed' : 'scheduled';
            }
          });
          S.save(data);
          render();
          N.showToast(ch.status === 'complete' ? 'Chapter marked complete.' : 'Chapter reopened.');
        });
      });

      chaptersEl.querySelectorAll('[data-edit-ch]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const ch = S.getChapterById(subject, btn.getAttribute('data-edit-ch'));
          if (ch) openChapterModal(ch);
        });
      });

      chaptersEl.querySelectorAll('[data-focus-ch]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const ch = S.getChapterById(subject, btn.getAttribute('data-focus-ch'));
          if (ch) startFocusForChapter(subject, ch);
        });
      });
    }

    document.querySelectorAll('[data-open-add-chapter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!activeSubjectId) return;
        openChapterModal(null);
      });
    });

    const closeBtn = document.getElementById('chapter-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeChapterModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeChapterModal();
      });
    }

    if (chapterForm) {
      chapterForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const subject = S.getSubjectById(data, activeSubjectId);
        if (!subject) return;
        const title = (chTitleInput.value || '').trim();
        if (!title) {
          chError.textContent = 'Please enter a chapter title.';
          chTitleInput.focus();
          return;
        }
        const mins = Math.max(10, Number(chMinsInput.value) || 50);
        const existingId = chIdInput.value;
        if (existingId) {
          const ch = S.getChapterById(subject, existingId);
          if (ch) {
            ch.title = title;
            ch.notes = (chNotesInput.value || '').trim();
            ch.estimatedMinutes = mins;
            ch.status = chStatusInput.value;
          }
          N.showToast('Chapter updated.');
        } else {
          subject.chapters.push({
            id: S.createId('ch'),
            title: title,
            notes: (chNotesInput.value || '').trim(),
            estimatedMinutes: mins,
            minutesSpent: 0,
            status: chStatusInput.value,
            scheduledDate: null
          });
          N.showToast('Chapter added to ' + subject.name + '.');
        }
        S.save(data);
        closeChapterModal();
        render();
      });
    }

    render();
  }

  /* =========================================================
   * 5. STUDY PLANNER PAGE (pages/planner.html)
   * ========================================================= */
  function initPlannerPage() {
    const data = S.load();
    let currentView = 'week'; // 'day' | 'week' | 'list'
    let subjectFilter = 'all';

    const viewButtons = document.querySelectorAll('[data-planner-view]');
    const filterContainer = document.getElementById('planner-subject-filters');
    const tasksContainer = document.getElementById('planner-tasks-container');
    const priorityTargetEl = document.getElementById('planner-daily-target');

    // Task Edit/Add Modal
    const taskModal = document.getElementById('task-modal');
    const taskModalTitle = document.getElementById('task-modal-title');
    const taskForm = document.getElementById('task-form');
    const taskIdInput = document.getElementById('task-id-input');
    const taskSubSelect = document.getElementById('task-subject-select');
    const taskTitleInput = document.getElementById('task-title-input');
    const taskDateInput = document.getElementById('task-date-input');
    const taskTimeInput = document.getElementById('task-time-input');
    const taskDurInput = document.getElementById('task-duration-input');
    const taskStatusSelect = document.getElementById('task-status-select');
    const taskDeleteBtn = document.getElementById('task-delete-btn');
    const taskError = document.getElementById('task-form-error');

    // Reschedule Preview Modal
    const reschedModal = document.getElementById('reschedule-modal');
    const reschedList = document.getElementById('reschedule-preview-list');
    const reschedApplyBtn = document.getElementById('reschedule-apply-btn');
    let pendingReschedule = [];

    function computeReschedulePreview() {
      const today = S.todayISO();
      const prefs = data.preferences || {};
      const studyDays = prefs.studyDays && prefs.studyDays.length ? prefs.studyDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const capMinutes = Math.round((Number(prefs.dailyHours) || 2) * 60);

      // Find missed tasks OR incomplete tasks strictly before today
      const toMove = (data.tasks || []).filter(function (t) {
        return t.status === 'missed' || (t.status !== 'completed' && t.date < today);
      });

      // Track planned minutes per future day
      const dayLoad = {};
      (data.tasks || []).forEach(function (t) {
        if (t.date >= today && t.status !== 'completed') {
          dayLoad[t.date] = (dayLoad[t.date] || 0) + (t.durationMinutes || 25);
        }
      });

      const proposals = [];
      toMove.forEach(function (task) {
        const dur = task.durationMinutes || 25;
        let placedDate = null;
        for (let offset = 0; offset < 21; offset++) {
          const candidate = S.addDaysISO(today, offset);
          const dayKey = S.getDayKey(candidate);
          if (studyDays.indexOf(dayKey) === -1) continue;
          const used = dayLoad[candidate] || 0;
          if (used + dur <= capMinutes || offset >= 14) {
            placedDate = candidate;
            dayLoad[candidate] = used + dur;
            break;
          }
        }
        if (placedDate) {
          proposals.push({
            task: task,
            oldDate: task.date,
            newDate: placedDate
          });
        }
      });
      return proposals;
    }

    function openReschedulePreview() {
      pendingReschedule = computeReschedulePreview();
      if (!pendingReschedule.length) {
        reschedList.innerHTML =
          '<div class="banner banner--teal mb-0">All tasks are already up to date. There are no missed or overdue sessions to reschedule.</div>';
        reschedApplyBtn.classList.add('hidden');
      } else {
        reschedApplyBtn.classList.remove('hidden');
        reschedList.innerHTML = pendingReschedule
          .map(function (item) {
            const sub = S.getSubjectById(data, item.task.subjectId);
            return (
              '<div class="diff-row">' +
                '<div class="fw-700">' + N.escapeHtml(sub ? sub.name : 'Study') + ' &mdash; ' + N.escapeHtml(item.task.title) + '</div>' +
                '<div class="text-sm text-secondary">' +
                  '<span class="pill pill--danger">' + N.escapeHtml(S.formatDateShort(item.oldDate)) + ' (Missed)</span>' +
                  ' &rarr; ' +
                  '<span class="pill pill--teal">' + N.escapeHtml(S.formatDateShort(item.newDate)) + ' (Scheduled)</span>' +
                '</div>' +
              '</div>'
            );
          })
          .join('');
      }
      reschedModal.classList.add('is-open');
    }

    function openTaskModal(task) {
      taskError.textContent = '';
      taskSubSelect.innerHTML = (data.subjects || [])
        .map(function (s) {
          return '<option value="' + s.id + '">' + N.escapeHtml(s.name) + '</option>';
        })
        .join('');

      if (!data.subjects.length) {
        taskSubSelect.innerHTML = '<option value="">General Study</option>';
      }

      if (task) {
        taskModalTitle.textContent = 'Edit study task';
        taskIdInput.value = task.id;
        taskSubSelect.value = task.subjectId || '';
        taskTitleInput.value = task.title;
        taskDateInput.value = task.date;
        taskTimeInput.value = task.timeSlot || '09:00 AM';
        taskDurInput.value = task.durationMinutes || 50;
        taskStatusSelect.value = task.status || 'scheduled';
        taskDeleteBtn.classList.remove('hidden');
      } else {
        taskModalTitle.textContent = 'Add study task';
        taskIdInput.value = '';
        taskTitleInput.value = '';
        taskDateInput.value = S.todayISO();
        taskTimeInput.value = '04:00 PM';
        taskDurInput.value = (data.preferences && data.preferences.focusMinutes) || 50;
        taskStatusSelect.value = 'scheduled';
        taskDeleteBtn.classList.add('hidden');
      }
      taskModal.classList.add('is-open');
      taskTitleInput.focus();
    }

    function renderFilters() {
      const chips = ['<button type="button" class="filter-chip' + (subjectFilter === 'all' ? ' is-active' : '') + '" data-sub-filter="all">All subjects</button>'];
      (data.subjects || []).forEach(function (s) {
        chips.push(
          '<button type="button" class="filter-chip' + (subjectFilter === s.id ? ' is-active' : '') + '" data-sub-filter="' + s.id + '">' +
            N.escapeHtml(s.name) +
          '</button>'
        );
      });
      filterContainer.innerHTML = chips.join('');
      filterContainer.querySelectorAll('[data-sub-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          subjectFilter = btn.getAttribute('data-sub-filter');
          render();
        });
      });
    }

    function renderTaskCard(t) {
      const sub = S.getSubjectById(data, t.subjectId);
      const subName = sub ? sub.name : 'Study';
      const subTag = sub ? sub.code : 'STUDY';
      const color = sub ? sub.color : 'purple';
      const st = getStatusMeta(t.status);
      const isCompleted = t.status === 'completed';
      const actionLabel = t.status === 'in_progress' ? 'Resume focus' : 'Start session';

      return (
        '<article class="card ' + getAccentClass(color) + '">' +
          '<div class="row-between mb-1">' +
            '<div class="row-wrap">' +
              '<span class="pill ' + getChipClass(color) + '">' + N.escapeHtml(subTag) + '</span>' +
              '<span class="pill ' + st.pill + '">' + st.label + '</span>' +
              '<span class="text-xs text-muted">' + N.escapeHtml(S.formatDateShort(t.date)) + (t.timeSlot ? ' &bull; ' + N.escapeHtml(t.timeSlot) : '') + '</span>' +
            '</div>' +
            '<span class="pill pill--neutral">' + t.durationMinutes + 'm</span>' +
          '</div>' +
          '<h3 class="mb-0">' + N.escapeHtml(subName) + '</h3>' +
          '<p class="text-secondary mb-2">' + N.escapeHtml(t.title) + '</p>' +
          '<div class="row-between">' +
            '<span class="text-xs text-muted">' + (t.blocksCompleted || 0) + ' of ' + (t.blocksTotal || 1) + ' blocks done</span>' +
            '<div class="row-wrap">' +
              (!isCompleted
                ? '<a href="group-session.html?taskId=' + encodeURIComponent(t.id) + '" class="btn btn--primary btn--sm">' + actionLabel + '</a>'
                : '') +
              '<button type="button" class="btn btn--soft btn--sm" data-complete-task="' + t.id + '">' +
                (isCompleted ? 'Reopen' : 'Mark complete') +
              '</button>' +
              '<button type="button" class="btn btn--outline btn--sm" data-edit-task="' + t.id + '">Edit</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }

    function render() {
      viewButtons.forEach(function (btn) {
        const v = btn.getAttribute('data-planner-view');
        btn.classList.toggle('is-active', v === currentView);
        btn.setAttribute('aria-pressed', String(v === currentView));
      });

      if (priorityTargetEl) {
        const hrs = (data.preferences && data.preferences.dailyHours) || 2;
        const mins = (data.preferences && data.preferences.focusMinutes) || 50;
        const count = Math.max(1, Math.floor((hrs * 60) / mins));
        priorityTargetEl.textContent = 'Target: ' + count + ' session' + (count === 1 ? '' : 's') + '/day (' + hrs + 'h)';
      }

      renderFilters();

      const today = S.todayISO();
      const weekEnd = S.addDaysISO(today, 6);
      const filtered = (data.tasks || [])
        .filter(function (t) {
          if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false;
          if (currentView === 'day') return t.date === today;
          if (currentView === 'week') return t.date >= S.addDaysISO(today, -1) && t.date <= weekEnd;
          return true;
        })
        .sort(function (a, b) {
          return a.date.localeCompare(b.date);
        });

      if (!filtered.length) {
        tasksContainer.innerHTML =
          '<div class="card card--subtle">' +
            '<p class="text-secondary mb-2">No tasks match this view yet.</p>' +
            '<button type="button" class="btn btn--primary btn--sm" id="empty-add-task">+ Add study task</button>' +
          '</div>';
        const emptyAdd = document.getElementById('empty-add-task');
        if (emptyAdd) emptyAdd.addEventListener('click', function () { openTaskModal(null); });
        return;
      }

      if (currentView === 'list') {
        tasksContainer.innerHTML = '<div class="stack">' + filtered.map(renderTaskCard).join('') + '</div>';
      } else {
        const groups = {};
        filtered.forEach(function (t) {
          if (!groups[t.date]) groups[t.date] = [];
          groups[t.date].push(t);
        });
        tasksContainer.innerHTML = Object.keys(groups)
          .sort()
          .map(function (dateISO) {
            const list = groups[dateISO];
            const totalM = list.reduce(function (s, t) { return s + (t.durationMinutes || 25); }, 0);
            const isToday = dateISO === today;
            const isPast = dateISO < today;
            return (
              '<section class="stack">' +
                '<div class="row-between">' +
                  '<div class="row-wrap">' +
                    '<h2 class="mb-0" style="font-size:1.05rem;">' + N.escapeHtml(S.formatDateLong(dateISO)) + '</h2>' +
                    (isToday ? '<span class="pill pill--purple">Today</span>' : '') +
                    (isPast ? '<span class="pill pill--neutral">Earlier</span>' : '') +
                  '</div>' +
                  '<span class="text-xs text-muted fw-600">' + formatDurationLabel(totalM) + ' total</span>' +
                '</div>' +
                '<div class="grid-2">' + list.map(renderTaskCard).join('') + '</div>' +
              '</section>'
            );
          })
          .join('');
      }

      tasksContainer.querySelectorAll('[data-complete-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-complete-task');
          const task = data.tasks.find(function (t) { return t.id === id; });
          if (!task) return;
          const nextDone = task.status !== 'completed';
          task.status = nextDone ? 'completed' : 'scheduled';
          if (nextDone) {
            task.blocksCompleted = Math.max(task.blocksCompleted || 0, task.blocksTotal || 1);
            const sub = S.getSubjectById(data, task.subjectId);
            const ch = S.getChapterById(sub, task.chapterId);
            if (ch) {
              ch.status = 'complete';
              ch.minutesSpent = (ch.minutesSpent || 0) + (task.durationMinutes || 25);
            }
            data.activityLog.push({
              id: S.createId('act'),
              date: S.todayISO(),
              timestamp: new Date().toISOString(),
              subjectId: task.subjectId,
              chapterId: task.chapterId,
              taskId: task.id,
              minutes: task.durationMinutes || 25,
              mode: 'focus',
              groupId: null
            });
          }
          S.save(data);
          render();
          N.showToast(nextDone ? 'Task marked complete and logged.' : 'Task reopened.');
        });
      });

      tasksContainer.querySelectorAll('[data-edit-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-edit-task');
          const task = data.tasks.find(function (t) { return t.id === id; });
          if (task) openTaskModal(task);
        });
      });
    }

    viewButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentView = btn.getAttribute('data-planner-view');
        render();
      });
    });

    document.querySelectorAll('[data-open-adjust]').forEach(function (btn) {
      btn.addEventListener('click', openReschedulePreview);
    });

    document.querySelectorAll('[data-open-add-task]').forEach(function (btn) {
      btn.addEventListener('click', function () { openTaskModal(null); });
    });

    if (reschedApplyBtn) {
      reschedApplyBtn.addEventListener('click', function () {
        pendingReschedule.forEach(function (item) {
          item.task.date = item.newDate;
          item.task.status = 'scheduled';
        });
        S.save(data);
        reschedModal.classList.remove('is-open');
        render();
        N.showToast('Schedule adjusted (' + pendingReschedule.length + ' task moved).');
      });
    }

    const reschedClose = document.getElementById('reschedule-modal-close');
    if (reschedClose) reschedClose.addEventListener('click', function () { reschedModal.classList.remove('is-open'); });
    const reschedCancel = document.getElementById('reschedule-cancel-btn');
    if (reschedCancel) reschedCancel.addEventListener('click', function () { reschedModal.classList.remove('is-open'); });

    const taskClose = document.getElementById('task-modal-close');
    if (taskClose) taskClose.addEventListener('click', function () { taskModal.classList.remove('is-open'); });

    if (taskDeleteBtn) {
      taskDeleteBtn.addEventListener('click', function () {
        const id = taskIdInput.value;
        data.tasks = data.tasks.filter(function (t) { return t.id !== id; });
        S.save(data);
        taskModal.classList.remove('is-open');
        render();
        N.showToast('Task removed.');
      });
    }

    if (taskForm) {
      taskForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const title = (taskTitleInput.value || '').trim();
        const dateVal = taskDateInput.value;
        if (!title) {
          taskError.textContent = 'Please enter a chapter or task name.';
          taskTitleInput.focus();
          return;
        }
        if (!dateVal) {
          taskError.textContent = 'Please choose a date.';
          taskDateInput.focus();
          return;
        }
        const mins = Math.max(10, Number(taskDurInput.value) || 25);
        const existingId = taskIdInput.value;
        if (existingId) {
          const t = data.tasks.find(function (item) { return item.id === existingId; });
          if (t) {
            t.subjectId = taskSubSelect.value;
            t.title = title;
            t.date = dateVal;
            t.timeSlot = (taskTimeInput.value || '').trim() || '09:00 AM';
            t.durationMinutes = mins;
            t.status = taskStatusSelect.value;
          }
          N.showToast('Task updated.');
        } else {
          data.tasks.push({
            id: S.createId('tsk'),
            subjectId: taskSubSelect.value,
            chapterId: null,
            title: title,
            date: dateVal,
            timeSlot: (taskTimeInput.value || '').trim() || '04:00 PM',
            durationMinutes: mins,
            blocksTotal: 1,
            blocksCompleted: 0,
            status: taskStatusSelect.value
          });
          N.showToast('Study task added.');
        }
        S.save(data);
        taskModal.classList.remove('is-open');
        render();
      });
    }

    render();
  }

  window.StudyFlowPlanner = {
    generateSuggestedPlan: generateSuggestedPlan,
    initSetupPage: initSetupPage,
    initSubjectsPage: initSubjectsPage,
    initReviewPlanPage: initReviewPlanPage,
    initSyllabusPage: initSyllabusPage,
    initPlannerPage: initPlannerPage
  };
})();
