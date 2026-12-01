/* StudyFlow Shared LocalStorage Store & Sample Data */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'studyflow_app_state_v1';
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEK_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function toISODate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseISODate(iso) {
    var parts = String(iso).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getTodayISO() {
    return toISODate(new Date());
  }

  function addDaysISO(iso, days) {
    var d = parseISODate(iso);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }

  function daysUntil(iso) {
    var today = parseISODate(getTodayISO());
    var target = parseISODate(iso);
    return Math.round((target - today) / 86400000);
  }

  function getDayShort(iso) {
    return DAY_NAMES[parseISODate(iso).getDay()];
  }

  function formatDateShort(iso) {
    if (!iso) return 'No date';
    var d = parseISODate(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function formatDateFull(iso) {
    if (!iso) return 'No date';
    var d = parseISODate(iso);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function getCurrentWeekDates() {
    var today = new Date();
    var jsDay = today.getDay(); // 0=Sun..6=Sat
    var offsetToMon = jsDay === 0 ? -6 : 1 - jsDay;
    var monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offsetToMon);
    var result = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      result.push({
        iso: toISODate(d),
        dayShort: WEEK_ORDER[i],
        label: formatDateShort(toISODate(d))
      });
    }
    return result;
  }

  function makeId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 8);
  }

  function createDefaultState() {
    var today = getTodayISO();
    var yesterday = addDaysISO(today, -1);
    var tomorrow = addDaysISO(today, 1);
    var dayAfter = addDaysISO(today, 2);
    var week = getCurrentWeekDates();

    // Seed realistic sample logs for earlier days in the current week (up to today)
    var sampleLogs = [];
    var seededMinutes = [120, 120, 150];
    var seededSubjects = ['subj-chem', 'subj-calc', 'subj-chem'];
    var seededChapters = [
      'Alkanes & Conformations',
      'Limits & Continuity',
      'Alkenes & Addition Reactions'
    ];
    for (var i = 0; i < 3; i++) {
      var logDate = week[i].iso <= today ? week[i].iso : addDaysISO(today, -(3 - i));
      sampleLogs.push({
        id: 'log-seed-' + (i + 1),
        date: logDate,
        minutes: seededMinutes[i],
        subjectId: seededSubjects[i],
        chapterTitle: seededChapters[i],
        groupId: i === 2 ? 'grp-chem' : null,
        isSample: true
      });
    }

    return {
      isSampleData: true,
      user: {
        name: 'Alex Morgan',
        email: 'alex@university.edu',
        academicLevel: 'College / Uni',
        loggedIn: false,
        rememberMe: true
      },
      preferences: {
        studyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        dailyHours: 2.0,
        focusMinutes: 25,
        breakMinutes: 5
      },
      subjects: [
        {
          id: 'subj-chem',
          name: 'Organic Chemistry',
          code: 'CHEM-231',
          examDate: addDaysISO(today, 28),
          difficulty: 4,
          color: 'indigo',
          isSample: true,
          chapters: [
            { id: 'ch-chem-1', title: 'Introduction to Organic Compounds', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Bonding, hybridization, and functional groups.' },
            { id: 'ch-chem-2', title: 'Alkanes & Conformations', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Newman projections and chair conformations.' },
            { id: 'ch-chem-3', title: 'Alkenes & Addition Reactions', status: 'in_progress', estimatedMinutes: 75, loggedMinutes: 50, notes: 'Hydroboration-oxidation and Markovnikov addition.' },
            { id: 'ch-chem-4', title: 'Stereochemistry & Chirality', status: 'planned', estimatedMinutes: 50, loggedMinutes: 0, notes: 'R/S configuration and enantiomers.' },
            { id: 'ch-chem-5', title: 'Alkyl Halides & SN1/SN2', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Nucleophilic substitution and elimination.' },
            { id: 'ch-chem-6', title: 'Alcohols & Ethers', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Synthesis and oxidation pathways.' },
            { id: 'ch-chem-7', title: 'Aromatic Compounds', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Benzene stability and electrophilic substitution.' },
            { id: 'ch-chem-8', title: 'Spectroscopy & NMR', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'IR peaks and proton NMR splitting.' }
          ]
        },
        {
          id: 'subj-bio',
          name: 'Cell Biology',
          code: 'BIO-104',
          examDate: addDaysISO(today, 36),
          difficulty: 3,
          color: 'teal',
          isSample: true,
          chapters: [
            { id: 'ch-bio-1', title: 'Membrane Transport', status: 'planned', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Diffusion, osmosis, and active pumps.' },
            { id: 'ch-bio-2', title: 'Cellular Respiration', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Glycolysis, citric acid cycle, ATP synthase.' },
            { id: 'ch-bio-3', title: 'Photosynthesis', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Light reactions and Calvin cycle.' },
            { id: 'ch-bio-4', title: 'Cell Signaling', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'GPCRs, kinases, and second messengers.' },
            { id: 'ch-bio-5', title: 'Mitosis & Meiosis', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Checkpoints and chromosome segregation.' },
            { id: 'ch-bio-6', title: 'Gene Expression', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Transcription factors and RNA processing.' }
          ]
        },
        {
          id: 'subj-calc',
          name: 'Calculus I',
          code: 'MATH-121',
          examDate: addDaysISO(today, 47),
          difficulty: 5,
          color: 'amber',
          isSample: true,
          chapters: [
            { id: 'ch-calc-1', title: 'Limits & Continuity', status: 'in_progress', estimatedMinutes: 50, loggedMinutes: 25, notes: 'One-sided limits and squeeze theorem.' },
            { id: 'ch-calc-2', title: 'Derivatives', status: 'planned', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Power, product, and quotient rules.' },
            { id: 'ch-calc-3', title: 'Chain Rule', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Composite function differentiation.' },
            { id: 'ch-calc-4', title: 'Implicit Differentiation', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Tangent slopes on implicit curves.' },
            { id: 'ch-calc-5', title: 'Related Rates', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Word problems with time rates.' },
            { id: 'ch-calc-6', title: 'Optimization', status: 'completed', estimatedMinutes: 50, loggedMinutes: 50, notes: 'Extrema on closed intervals.' },
            { id: 'ch-calc-7', title: 'Mean Value Theorem', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Rolle theorem and curve analysis.' },
            { id: 'ch-calc-8', title: 'Integration Basics', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Riemann sums and Fundamental Theorem.' },
            { id: 'ch-calc-9', title: 'Substitution Rule', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'u-substitution for definite integrals.' },
            { id: 'ch-calc-10', title: 'Applications of Integrals', status: 'not_started', estimatedMinutes: 50, loggedMinutes: 0, notes: 'Area between curves and volumes.' }
          ]
        }
      ],
      tasks: [
        {
          id: 'task-missed-1',
          date: yesterday,
          subjectId: 'subj-bio',
          chapterId: 'ch-bio-1',
          title: 'Chapter 1: Membrane Transport',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'missed',
          scheduledTime: '5:00 PM',
          isSample: true
        },
        {
          id: 'task-today-1',
          date: today,
          subjectId: 'subj-chem',
          chapterId: 'ch-chem-3',
          title: 'Chapter 3: Alkenes & Addition Reactions',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 1,
          status: 'in_progress',
          scheduledTime: '2:00 PM',
          isSample: true
        },
        {
          id: 'task-today-2',
          date: today,
          subjectId: 'subj-calc',
          chapterId: 'ch-calc-1',
          title: 'Chapter 1: Limits & Continuity',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'planned',
          scheduledTime: '4:00 PM',
          isSample: true
        },
        {
          id: 'task-tmrw-1',
          date: tomorrow,
          subjectId: 'subj-chem',
          chapterId: 'ch-chem-4',
          title: 'Chapter 4: Stereochemistry & Chirality',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'planned',
          scheduledTime: '10:00 AM',
          isSample: true
        },
        {
          id: 'task-tmrw-2',
          date: tomorrow,
          subjectId: 'subj-bio',
          chapterId: 'ch-bio-5',
          title: 'Chapter 5: Mitosis & Meiosis',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'planned',
          scheduledTime: '3:00 PM',
          isSample: true
        },
        {
          id: 'task-day2-1',
          date: dayAfter,
          subjectId: 'subj-calc',
          chapterId: 'ch-calc-2',
          title: 'Chapter 2: Derivatives',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'planned',
          scheduledTime: '11:00 AM',
          isSample: true
        },
        {
          id: 'task-day2-2',
          date: dayAfter,
          subjectId: 'subj-chem',
          chapterId: 'ch-chem-5',
          title: 'Chapter 5: Alkyl Halides & SN1/SN2',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksDone: 0,
          status: 'planned',
          scheduledTime: '4:00 PM',
          isSample: true
        }
      ],
      studyLogs: sampleLogs,
      groups: [
        {
          id: 'grp-chem',
          name: 'Organic Chemistry Cohort',
          subject: 'Organic Chemistry',
          code: 'CHEM-4821',
          joined: true,
          isDemo: true,
          shareFocusBlocks: false,
          muted: false,
          weeklyTargetHours: 12,
          sharedGoalBlocks: 8,
          completedSharedBlocks: 5,
          coveredChapters: [
            { title: 'Ch. 2 Alkanes', done: true },
            { title: 'Ch. 3 Alkenes', done: true },
            { title: 'Ch. 4 Stereochemistry', done: false }
          ],
          nextSession: {
            title: 'Chapter 3 Problem Set & Review',
            timeLabel: 'Today, 4:00 PM',
            durationMinutes: 50,
            rsvp: true
          },
          members: [
            { id: 'm-you', initials: 'AM', name: 'Alex M.', isYou: true, status: 'Ready for local session', sessionsAttended: 3, contribution: 'Goals: On track' },
            { id: 'm-maya', initials: 'MK', name: 'Maya K.', isYou: false, status: 'Sample member • Ch. 3', sessionsAttended: 4, contribution: 'Contributed to Ch. 2 & 3' },
            { id: 'm-david', initials: 'DL', name: 'David L.', isYou: false, status: 'Sample member • Scheduled 4 PM', sessionsAttended: 3, contribution: 'Contributed to Ch. 3' },
            { id: 'm-sarah', initials: 'ST', name: 'Sarah T.', isYou: false, status: 'Sample member • Offline', sessionsAttended: 2, contribution: 'Contributed to Ch. 1' }
          ],
          demoWeeklyHours: [2.5, 3.0, 2.0, 2.0, 0, 0, 0],
          messages: [
            {
              id: 'msg-1',
              author: 'Maya K.',
              role: 'Sample Coordinator',
              tag: 'Session Update',
              time: 'Today, 1:15 PM',
              body: 'Reminder: Moved today’s practice block to 4:00 PM. We are reviewing Chapter 3 problem set 1–15.',
              noteTitle: '',
              rsvpCount: 3,
              isDemo: true
            },
            {
              id: 'msg-2',
              author: 'Alex M.',
              role: 'You',
              tag: 'Milestone Completed',
              time: 'Yesterday, 5:45 PM',
              body: 'Finished a 50-minute focus block on Alkenes! Shared summary notes are attached below.',
              noteTitle: 'Ch. 3 Alkenes Reaction Summary (Sample Note)',
              noteBody: 'Key reactions: 1) Hydroboration-oxidation gives anti-Markovnikov syn-addition alcohol. 2) Oxymercuration gives Markovnikov alcohol without carbocation rearrangement.',
              rsvpCount: 0,
              isDemo: true
            },
            {
              id: 'msg-3',
              author: 'David L.',
              role: 'Sample Member',
              tag: 'Study Plan Shared',
              time: 'Monday, 10:00 AM',
              body: 'Added Friday session target: Complete 10 synthesis reaction problems.',
              noteTitle: '',
              rsvpCount: 0,
              isDemo: true
            }
          ]
        },
        {
          id: 'grp-calc',
          name: 'Calculus I Problem Solvers',
          subject: 'Calculus I',
          code: 'CALC-2047',
          joined: true,
          isDemo: true,
          shareFocusBlocks: false,
          muted: false,
          weeklyTargetHours: 8,
          sharedGoalBlocks: 6,
          completedSharedBlocks: 3,
          coveredChapters: [
            { title: 'Ch. 1 Limits', done: true },
            { title: 'Ch. 2 Derivatives', done: false }
          ],
          nextSession: {
            title: 'Derivatives Review',
            timeLabel: 'Tomorrow, 6:00 PM',
            durationMinutes: 50,
            rsvp: false
          },
          members: [
            { id: 'm-you', initials: 'AM', name: 'Alex M.', isYou: true, status: 'Ready for local session', sessionsAttended: 2, contribution: 'Goals: On track' },
            { id: 'm-jordan', initials: 'JP', name: 'Jordan P.', isYou: false, status: 'Sample member • Ch. 2', sessionsAttended: 3, contribution: 'Contributed to Ch. 1' },
            { id: 'm-priya', initials: 'PS', name: 'Priya S.', isYou: false, status: 'Sample member • Offline', sessionsAttended: 2, contribution: 'Contributed to Ch. 2' }
          ],
          demoWeeklyHours: [1.5, 2.0, 1.0, 0, 0, 0, 0],
          messages: [
            {
              id: 'msg-c1',
              author: 'Jordan P.',
              role: 'Sample Coordinator',
              tag: 'Session Update',
              time: 'Yesterday, 6:30 PM',
              body: 'Tomorrow at 6:00 PM we will practice product, quotient, and chain rule problems.',
              noteTitle: '',
              rsvpCount: 2,
              isDemo: true
            }
          ]
        },
        {
          id: 'grp-bio',
          name: 'Cell Biology Study Circle',
          subject: 'Cell Biology',
          code: 'BIO-3310',
          joined: false,
          isDemo: true,
          shareFocusBlocks: false,
          muted: false,
          weeklyTargetHours: 6,
          sharedGoalBlocks: 4,
          completedSharedBlocks: 2,
          coveredChapters: [
            { title: 'Ch. 1 Membrane Transport', done: true },
            { title: 'Ch. 5 Mitosis & Meiosis', done: false }
          ],
          nextSession: {
            title: 'Membrane Transport Diagram Check',
            timeLabel: 'Friday, 5:00 PM',
            durationMinutes: 50,
            rsvp: false
          },
          members: [
            { id: 'm-elena', initials: 'ER', name: 'Elena R.', isYou: false, status: 'Sample member • Ch. 1', sessionsAttended: 2, contribution: 'Contributed to Ch. 1' },
            { id: 'm-sam', initials: 'SK', name: 'Sam K.', isYou: false, status: 'Sample member • Ch. 5', sessionsAttended: 2, contribution: 'Contributed to Ch. 5' }
          ],
          demoWeeklyHours: [1.0, 1.5, 0, 0, 0, 0, 0],
          messages: [
            {
              id: 'msg-b1',
              author: 'Elena R.',
              role: 'Sample Coordinator',
              tag: 'Study Plan Shared',
              time: 'Monday, 3:00 PM',
              body: 'Use invite code BIO-3310 to preview this demo study group.',
              noteTitle: '',
              rsvpCount: 1,
              isDemo: true
            }
          ]
        }
      ],
      activeGroupId: 'grp-chem',
      activeSessionContext: {
        mode: 'task',
        taskId: 'task-today-1',
        subjectId: 'subj-chem',
        chapterId: 'ch-chem-3',
        groupId: 'grp-chem'
      }
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var initial = createDefaultState();
        saveState(initial);
        return initial;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.subjects) || !parsed.preferences) {
        var reset = createDefaultState();
        saveState(reset);
        return reset;
      }
      return parsed;
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota errors in restricted preview modes
    }
  }

  function resetDemoData() {
    var fresh = createDefaultState();
    saveState(fresh);
    return fresh;
  }

  function getSubjectById(state, id) {
    return state.subjects.find(function (s) { return s.id === id; }) || null;
  }

  function getGroupById(state, id) {
    return state.groups.find(function (g) { return g.id === id; }) || null;
  }

  function getActiveGroup(state) {
    var joined = state.groups.filter(function (g) { return g.joined; });
    var active = getGroupById(state, state.activeGroupId);
    if (active && active.joined) return active;
    return joined[0] || state.groups[0] || null;
  }

  /* Builds a deterministic suggested schedule across available study days */
  function generateSchedule(state) {
    var prefs = state.preferences;
    var activeDays = prefs.studyDays && prefs.studyDays.length ? prefs.studyDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    var blockMinutes = (prefs.focusMinutes || 25) === 50 ? 50 : 50; // 2x25 or 1x50 block
    var sessionsPerDay = Math.max(1, Math.round((prefs.dailyHours * 60) / blockMinutes));

    // Preserve completed, in-progress, and missed tasks; rebuild future planned tasks
    var preserved = (state.tasks || []).filter(function (t) {
      return t.status === 'completed' || t.status === 'in_progress' || t.status === 'missed';
    });
    var preservedChapterKeys = {};
    preserved.forEach(function (t) {
      if (t.chapterId) preservedChapterKeys[t.chapterId] = true;
    });

    // Rank subjects by exam urgency + difficulty
    var rankedSubjects = state.subjects.slice().sort(function (a, b) {
      var scoreA = (a.difficulty || 3) * 10 + Math.max(0, 60 - daysUntil(a.examDate));
      var scoreB = (b.difficulty || 3) * 10 + Math.max(0, 60 - daysUntil(b.examDate));
      return scoreB - scoreA;
    });

    // Collect pending chapters across subjects in round-robin priority order
    var queues = rankedSubjects.map(function (subj) {
      return {
        subject: subj,
        chapters: (subj.chapters || []).filter(function (ch) {
          return ch.status !== 'completed' && !preservedChapterKeys[ch.id];
        })
      };
    });

    var pendingItems = [];
    var added = true;
    while (added) {
      added = false;
      for (var q = 0; q < queues.length; q++) {
        if (queues[q].chapters.length > 0) {
          pendingItems.push({
            subject: queues[q].subject,
            chapter: queues[q].chapters.shift()
          });
          added = true;
        }
      }
    }

    var generated = [];
    var today = getTodayISO();
    var cursorDay = 0;
    var itemIdx = 0;
    var timeSlots = ['9:30 AM', '11:30 AM', '2:00 PM', '4:00 PM', '6:30 PM', '8:00 PM'];

    while (itemIdx < pendingItems.length && cursorDay < 21) {
      var dateIso = addDaysISO(today, cursorDay);
      var dayShort = getDayShort(dateIso);
      if (activeDays.indexOf(dayShort) !== -1) {
        var existingTodayCount = preserved.filter(function (t) { return t.date === dateIso; }).length;
        var slotsAvailable = Math.max(0, sessionsPerDay - existingTodayCount);
        for (var s = 0; s < slotsAvailable && itemIdx < pendingItems.length; s++) {
          var item = pendingItems[itemIdx++];
          generated.push({
            id: makeId('task'),
            date: dateIso,
            subjectId: item.subject.id,
            chapterId: item.chapter.id,
            title: item.chapter.title,
            durationMinutes: blockMinutes,
            blocksTotal: prefs.focusMinutes === 50 ? 1 : 2,
            blocksDone: 0,
            status: 'planned',
            scheduledTime: timeSlots[(existingTodayCount + s) % timeSlots.length],
            isSample: false
          });
        }
      }
      cursorDay++;
    }

    state.tasks = preserved.concat(generated);
    saveState(state);
    return state.tasks;
  }

  function showToast(message) {
    var existing = document.getElementById('sf-toast');
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'sf-toast';
      existing.className = 'toast';
      existing.setAttribute('role', 'status');
      existing.setAttribute('aria-live', 'polite');
      document.body.appendChild(existing);
    }
    existing.textContent = message;
    existing.hidden = false;
    clearTimeout(existing._timer);
    existing._timer = setTimeout(function () {
      existing.hidden = true;
    }, 3200);
  }

  function mountAccountModal(triggerSelector) {
    var triggers = document.querySelectorAll(triggerSelector || '[data-account-trigger]');
    if (!triggers.length) return;

    var backdrop = document.getElementById('sf-account-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sf-account-modal';
      backdrop.className = 'modal-backdrop';
      backdrop.hidden = true;
      backdrop.innerHTML =
        '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="sf-account-title">' +
          '<div class="modal-header">' +
            '<h2 id="sf-account-title" class="section-heading">Account & Demo Data</h2>' +
            '<button type="button" class="icon-btn" id="sf-account-close" aria-label="Close account menu">✕</button>' +
          '</div>' +
          '<div class="card card--soft" id="sf-account-summary"></div>' +
          '<div class="form-stack">' +
            '<a class="btn btn--outline btn--full" href="../setup-plan/index.html">Study preferences</a>' +
            '<a class="btn btn--outline btn--full" href="../study-groups/index.html">Study groups</a>' +
            '<a class="btn btn--outline btn--full" href="../login/index.html">Demo log in / Sign up</a>' +
            '<a class="btn btn--ghost btn--full" href="../welcome/index.html">Welcome screen</a>' +
          '</div>' +
          '<div class="card card--tinted" id="sf-reset-box">' +
            '<p class="small-text"><strong>Local Demo Storage:</strong> Your plans, subjects, and group activity are saved only in this browser.</p>' +
            '<div id="sf-reset-actions" class="chip-row">' +
              '<button type="button" class="btn btn--danger btn--sm btn--full" id="sf-reset-prompt-btn">Reset demo data</button>' +
            '</div>' +
            '<div id="sf-reset-confirm-box" class="form-stack hidden">' +
              '<p class="field-error">Restore original sample data and clear your edits?</p>' +
              '<div class="chip-row">' +
                '<button type="button" class="btn btn--danger btn--sm" id="sf-reset-confirm-btn">Yes, reset data</button>' +
                '<button type="button" class="btn btn--outline btn--sm" id="sf-reset-cancel-btn">Cancel</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);
    }

    function refreshSummary() {
      var st = loadState();
      var el = document.getElementById('sf-account-summary');
      var statusLabel = st.user.loggedIn ? 'Demo session active' : 'Sample guest mode';
      var dataLabel = st.isSampleData ? 'Using sample study data' : 'Using your custom study data';
      el.innerHTML =
        '<p class="section-heading">' + escapeHtml(st.user.name) + '</p>' +
        '<p class="small-text">' + escapeHtml(st.user.email) + ' • ' + escapeHtml(st.user.academicLevel) + '</p>' +
        '<p class="small-text">' + statusLabel + ' • ' + dataLabel + '</p>';
    }

    function openModal() {
      refreshSummary();
      document.getElementById('sf-reset-actions').classList.remove('hidden');
      document.getElementById('sf-reset-confirm-box').classList.add('hidden');
      backdrop.hidden = false;
      document.getElementById('sf-account-close').focus();
    }

    function closeModal() {
      backdrop.hidden = true;
    }

    triggers.forEach(function (btn) {
      btn.addEventListener('click', openModal);
    });

    document.getElementById('sf-account-close').addEventListener('click', closeModal);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !backdrop.hidden) closeModal();
    });

    document.getElementById('sf-reset-prompt-btn').addEventListener('click', function () {
      document.getElementById('sf-reset-actions').classList.add('hidden');
      document.getElementById('sf-reset-confirm-box').classList.remove('hidden');
    });

    document.getElementById('sf-reset-cancel-btn').addEventListener('click', function () {
      document.getElementById('sf-reset-confirm-box').classList.add('hidden');
      document.getElementById('sf-reset-actions').classList.remove('hidden');
    });

    document.getElementById('sf-reset-confirm-btn').addEventListener('click', function () {
      resetDemoData();
      closeModal();
      showToast('Demo data restored to sample defaults.');
      setTimeout(function () {
        global.location.reload();
      }, 450);
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.StudyFlow = {
    loadState: loadState,
    saveState: saveState,
    resetDemoData: resetDemoData,
    getTodayISO: getTodayISO,
    addDaysISO: addDaysISO,
    daysUntil: daysUntil,
    getDayShort: getDayShort,
    formatDateShort: formatDateShort,
    formatDateFull: formatDateFull,
    getCurrentWeekDates: getCurrentWeekDates,
    makeId: makeId,
    getSubjectById: getSubjectById,
    getGroupById: getGroupById,
    getActiveGroup: getActiveGroup,
    generateSchedule: generateSchedule,
    showToast: showToast,
    mountAccountModal: mountAccountModal,
    escapeHtml: escapeHtml
  };
})(window);
