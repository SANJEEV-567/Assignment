/**
 * StudyFlow localStorage Persistence & Sample Data Module
 * Stores all user subjects, study preferences, tasks, focus logs, and simulated group demos locally.
 */
(function () {
  const STORAGE_KEY = 'studyflow_data_v1';
  const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function pad(num) {
    return String(num).padStart(2, '0');
  }

  function toISO(dateObj) {
    return (
      dateObj.getFullYear() +
      '-' +
      pad(dateObj.getMonth() + 1) +
      '-' +
      pad(dateObj.getDate())
    );
  }

  function parseISO(iso) {
    const parts = (iso || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) {
      return new Date();
    }
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function todayISO() {
    return toISO(new Date());
  }

  function addDaysISO(baseISO, offset) {
    const d = parseISO(baseISO);
    d.setDate(d.getDate() + offset);
    return toISO(d);
  }

  function daysUntil(targetISO) {
    const start = parseISO(todayISO());
    const end = parseISO(targetISO);
    return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }

  function getDayKey(iso) {
    const d = parseISO(iso);
    const idx = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
    return DAY_ORDER[idx];
  }

  function getWeekDates(referenceISO) {
    const ref = parseISO(referenceISO || todayISO());
    const mondayOffset = -((ref.getDay() + 6) % 7);
    const monday = new Date(ref);
    monday.setDate(ref.getDate() + mondayOffset);
    const list = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      list.push(toISO(cur));
    }
    return list;
  }

  function formatDateShort(iso) {
    if (!iso) return 'No date';
    const d = parseISO(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function formatDateLong(iso) {
    if (!iso) return 'No date';
    const d = parseISO(iso);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
  }

  function createId(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  }

  function buildDemoGroups() {
    return {
      activeGroupId: 'grp_orgchem',
      list: [
        {
          id: 'grp_orgchem',
          name: 'Organic Chemistry Cohort',
          subjectTag: 'ORGANIC CHEMISTRY',
          code: '482182',
          color: 'purple',
          isDemo: true,
          joined: true,
          muted: false,
          privacyShareBlocks: true,
          nextSession: {
            title: 'Chapter 3: Alkenes & Reactions',
            dateLabel: 'Today',
            timeLabel: '4:00 PM',
            durationMinutes: 50
          },
          weeklyGoalHours: 12,
          completedGroupHours: 9.5,
          sharedChapters: [
            { label: 'Ch. 1 General Review', done: true },
            { label: 'Ch. 2 Alkanes', done: true },
            { label: 'Ch. 3 Alkenes', done: false },
            { label: 'Ch. 4 Alkynes', done: false }
          ],
          weeklyHoursByDay: {
            Mon: 2.5,
            Tue: 3.0,
            Wed: 2.0,
            Thu: 2.0,
            Fri: 0,
            Sat: 0
          },
          members: [
            {
              id: 'm_you',
              initials: 'AM',
              name: 'Alex M. (You)',
              isYou: true,
              status: 'Available • Ready for 4 PM session',
              sessionsAttended: 3,
              contribution: 'Goals: On track'
            },
            {
              id: 'm_maya',
              initials: 'MK',
              name: 'Maya K.',
              isYou: false,
              status: 'Focusing on Ch. 3 (Demo)',
              sessionsAttended: 4,
              contribution: 'Contributed to Ch. 2 & 3'
            },
            {
              id: 'm_david',
              initials: 'DL',
              name: 'David L.',
              isYou: false,
              status: 'Away • Next active at 4:00 PM',
              sessionsAttended: 3,
              contribution: 'Contributed to Ch. 3'
            },
            {
              id: 'm_sarah',
              initials: 'ST',
              name: 'Sarah T.',
              isYou: false,
              status: 'Taking short break',
              sessionsAttended: 2,
              contribution: 'Contributed to Ch. 1'
            }
          ],
          updates: [
            {
              id: 'upd_1',
              author: 'Maya K.',
              role: 'Coordinator',
              isYou: false,
              tag: 'Session Update',
              timestampLabel: 'Today, 1:15 PM',
              text: 'Reminder: We moved today’s practice session 30 minutes earlier to 4:00 PM so everyone can make dinner. Covering Chapter 3 problems 1–15.',
              rsvpCount: 3,
              rsvpByYou: true,
              attachment: null
            },
            {
              id: 'upd_2',
              author: 'Alex M.',
              role: 'You',
              isYou: true,
              tag: 'Milestone Completed',
              timestampLabel: 'Yesterday, 5:45 PM',
              text: 'Finished a 50-minute focus block on Alkenes! Summary notes are ready for review.',
              rsvpCount: 2,
              rsvpByYou: false,
              attachment: {
                name: 'Ch3_Alkenes_Reaction_Map.txt',
                preview:
                  'Key Alkene Reactions Summary:\n1. Hydroboration-Oxidation: Anti-Markovnikov, syn addition.\n2. Oxymercuration: Markovnikov without rearrangement.\n3. Ozonolysis: Cleaves C=C into carbonyls.'
              }
            },
            {
              id: 'upd_3',
              author: 'David L.',
              role: 'Member',
              isYou: false,
              tag: 'Study Plan Shared',
              timestampLabel: 'Monday, 10:00 AM',
              text: 'Added our Friday session goal: Complete 10 synthesis reaction problems together.',
              rsvpCount: 3,
              rsvpByYou: false,
              attachment: null
            }
          ]
        },
        {
          id: 'grp_calc',
          name: 'Calculus I Problem Solvers',
          subjectTag: 'CALCULUS I',
          code: '319447',
          color: 'teal',
          isDemo: true,
          joined: true,
          muted: false,
          privacyShareBlocks: false,
          nextSession: {
            title: 'Derivatives & Chain Rule Review',
            dateLabel: 'Tomorrow',
            timeLabel: '6:00 PM',
            durationMinutes: 50
          },
          weeklyGoalHours: 8,
          completedGroupHours: 5.0,
          sharedChapters: [
            { label: 'Ch. 1 Limits', done: true },
            { label: 'Ch. 2 Continuity', done: true },
            { label: 'Ch. 3 Derivatives', done: false }
          ],
          weeklyHoursByDay: {
            Mon: 1.5,
            Tue: 2.0,
            Wed: 1.5,
            Thu: 0,
            Fri: 0,
            Sat: 0
          },
          members: [
            {
              id: 'm_you2',
              initials: 'AM',
              name: 'Alex M. (You)',
              isYou: true,
              status: 'Private study mode',
              sessionsAttended: 2,
              contribution: 'Goals: Steady'
            },
            {
              id: 'm_elena',
              initials: 'ER',
              name: 'Elena R.',
              isYou: false,
              status: 'Scheduled for tomorrow 6 PM',
              sessionsAttended: 3,
              contribution: 'Contributed to Ch. 2'
            },
            {
              id: 'm_noah',
              initials: 'NP',
              name: 'Noah P.',
              isYou: false,
              status: 'Offline',
              sessionsAttended: 2,
              contribution: 'Contributed to Ch. 1'
            }
          ],
          updates: [
            {
              id: 'upd_c1',
              author: 'Elena R.',
              role: 'Coordinator',
              isYou: false,
              tag: 'Session Update',
              timestampLabel: 'Yesterday, 4:10 PM',
              text: 'Tomorrow at 6:00 PM we will run one 50-minute focus block on derivative practice problems.',
              rsvpCount: 2,
              rsvpByYou: false,
              attachment: null
            }
          ]
        },
        {
          id: 'grp_bio',
          name: 'Cell Biology Study Circle',
          subjectTag: 'CELL BIOLOGY',
          code: '554210',
          color: 'amber',
          isDemo: true,
          joined: false,
          muted: false,
          privacyShareBlocks: false,
          nextSession: {
            title: 'Chapter 4: Cellular Respiration',
            dateLabel: 'Friday',
            timeLabel: '5:00 PM',
            durationMinutes: 25
          },
          weeklyGoalHours: 6,
          completedGroupHours: 3.0,
          sharedChapters: [
            { label: 'Ch. 1 Membrane Transport', done: true },
            { label: 'Ch. 4 Cellular Respiration', done: false }
          ],
          weeklyHoursByDay: {
            Mon: 1.0,
            Tue: 1.0,
            Wed: 1.0,
            Thu: 0,
            Fri: 0,
            Sat: 0
          },
          members: [
            {
              id: 'm_priya',
              initials: 'PK',
              name: 'Priya K.',
              isYou: false,
              status: 'Reviewing glycolysis diagrams',
              sessionsAttended: 3,
              contribution: 'Contributed to Ch. 1'
            }
          ],
          updates: [
            {
              id: 'upd_b1',
              author: 'Priya K.',
              role: 'Coordinator',
              isYou: false,
              tag: 'Study Plan Shared',
              timestampLabel: 'Today, 9:30 AM',
              text: 'Use code 554210 to join our local demo Biology circle!',
              rsvpCount: 1,
              rsvpByYou: false,
              attachment: null
            }
          ]
        }
      ]
    };
  }

  function buildSampleData() {
    const today = todayISO();
    const yesterday = addDaysISO(today, -1);
    const twoDaysAgo = addDaysISO(today, -2);
    const tomorrow = addDaysISO(today, 1);
    const inTwoDays = addDaysISO(today, 2);
    const inThreeDays = addDaysISO(today, 3);

    return {
      meta: {
        isSampleMode: true,
        user: {
          signedIn: true,
          name: 'Alex Morgan',
          email: 'alex@university.edu',
          academicLevel: 'College / Uni',
          isDemoUser: true
        },
        lastUpdated: new Date().toISOString()
      },
      preferences: {
        studyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        dailyHours: 2.0,
        focusMinutes: 50,
        breakMinutes: 10
      },
      subjects: [
        {
          id: 'sub_orgchem',
          name: 'Organic Chemistry',
          code: 'CHEM',
          color: 'purple',
          examDate: addDaysISO(today, 28),
          difficulty: 4,
          chapters: [
            {
              id: 'ch_oc_1',
              title: 'Chapter 1: Introduction & Bonding',
              notes: 'Hybridization, Lewis structures, and polarity',
              estimatedMinutes: 100,
              minutesSpent: 100,
              status: 'complete',
              scheduledDate: twoDaysAgo
            },
            {
              id: 'ch_oc_2',
              title: 'Chapter 2: Alkanes & Conformations',
              notes: 'Newman projections and chair conformations',
              estimatedMinutes: 100,
              minutesSpent: 100,
              status: 'complete',
              scheduledDate: yesterday
            },
            {
              id: 'ch_oc_3',
              title: 'Chapter 3: Alkenes & Reactions',
              notes: 'Hydroboration, addition mechanisms',
              estimatedMinutes: 100,
              minutesSpent: 50,
              status: 'in_progress',
              scheduledDate: today
            },
            {
              id: 'ch_oc_4',
              title: 'Chapter 4: Stereochemistry & Chirality',
              notes: 'R/S configurations and optical activity',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'planned',
              scheduledDate: tomorrow
            },
            {
              id: 'ch_oc_5',
              title: 'Chapter 5: Alkyl Halides & Substitution',
              notes: 'SN1 vs SN2 reaction pathways',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: inTwoDays
            },
            {
              id: 'ch_oc_6',
              title: 'Chapter 6: Alcohols & Ethers',
              notes: 'Synthesis and oxidation reactions',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: null
            }
          ]
        },
        {
          id: 'sub_bio',
          name: 'Cell Biology',
          code: 'BIO',
          color: 'teal',
          examDate: addDaysISO(today, 36),
          difficulty: 3,
          chapters: [
            {
              id: 'ch_bio_1',
              title: 'Chapter 1: Cell Membranes & Organelles',
              notes: 'Fluid mosaic model and organelle roles',
              estimatedMinutes: 50,
              minutesSpent: 50,
              status: 'complete',
              scheduledDate: twoDaysAgo
            },
            {
              id: 'ch_bio_2',
              title: 'Chapter 2: Membrane Transport',
              notes: 'Active transport and ion pumps',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'planned',
              scheduledDate: tomorrow
            },
            {
              id: 'ch_bio_3',
              title: 'Chapter 3: Enzyme Kinetics',
              notes: 'Michaelis-Menten and inhibition types',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: inThreeDays
            },
            {
              id: 'ch_bio_4',
              title: 'Chapter 4: Cellular Respiration',
              notes: 'Glycolysis, citric acid cycle, oxidative phosphorylation',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: null
            }
          ]
        },
        {
          id: 'sub_calc',
          name: 'Calculus I',
          code: 'MATH',
          color: 'amber',
          examDate: addDaysISO(today, 47),
          difficulty: 5,
          chapters: [
            {
              id: 'ch_calc_1',
              title: 'Chapter 1: Limits & Continuity',
              notes: 'Limit laws, squeeze theorem, continuity',
              estimatedMinutes: 50,
              minutesSpent: 50,
              status: 'complete',
              scheduledDate: twoDaysAgo
            },
            {
              id: 'ch_calc_2',
              title: 'Chapter 2: Derivatives & Chain Rule',
              notes: 'Product, quotient, and chain rules',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'planned',
              scheduledDate: today
            },
            {
              id: 'ch_calc_3',
              title: 'Chapter 3: Implicit Differentiation',
              notes: 'Related rates and tangent slopes',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'planned',
              scheduledDate: yesterday
            },
            {
              id: 'ch_calc_4',
              title: 'Chapter 4: Optimization & Extrema',
              notes: 'First and second derivative tests',
              estimatedMinutes: 50,
              minutesSpent: 0,
              status: 'not_started',
              scheduledDate: inTwoDays
            }
          ]
        }
      ],
      tasks: [
        {
          id: 'tsk_1',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_1',
          title: 'Chapter 1: Introduction & Bonding',
          date: twoDaysAgo,
          timeSlot: '09:00 AM',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksCompleted: 2,
          status: 'completed'
        },
        {
          id: 'tsk_2',
          subjectId: 'sub_bio',
          chapterId: 'ch_bio_1',
          title: 'Chapter 1: Cell Membranes & Organelles',
          date: twoDaysAgo,
          timeSlot: '10:30 AM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 1,
          status: 'completed'
        },
        {
          id: 'tsk_3',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_2',
          title: 'Chapter 2: Alkanes & Conformations',
          date: yesterday,
          timeSlot: '09:00 AM',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksCompleted: 2,
          status: 'completed'
        },
        {
          id: 'tsk_4',
          subjectId: 'sub_calc',
          chapterId: 'ch_calc_3',
          title: 'Chapter 3: Implicit Differentiation',
          date: yesterday,
          timeSlot: '04:00 PM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'missed'
        },
        {
          id: 'tsk_5',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_3',
          title: 'Chapter 3: Alkenes & Reactions',
          date: today,
          timeSlot: '02:00 PM',
          durationMinutes: 50,
          blocksTotal: 2,
          blocksCompleted: 1,
          status: 'in_progress'
        },
        {
          id: 'tsk_6',
          subjectId: 'sub_calc',
          chapterId: 'ch_calc_2',
          title: 'Chapter 2: Derivatives & Chain Rule',
          date: today,
          timeSlot: '04:00 PM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'scheduled'
        },
        {
          id: 'tsk_7',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_4',
          title: 'Chapter 4: Stereochemistry & Chirality',
          date: tomorrow,
          timeSlot: '09:30 AM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'scheduled'
        },
        {
          id: 'tsk_8',
          subjectId: 'sub_bio',
          chapterId: 'ch_bio_2',
          title: 'Chapter 2: Membrane Transport',
          date: tomorrow,
          timeSlot: '11:00 AM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'scheduled'
        },
        {
          id: 'tsk_9',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_5',
          title: 'Chapter 5: Alkyl Halides & Substitution',
          date: inTwoDays,
          timeSlot: '10:00 AM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'scheduled'
        },
        {
          id: 'tsk_10',
          subjectId: 'sub_calc',
          chapterId: 'ch_calc_4',
          title: 'Chapter 4: Optimization & Extrema',
          date: inTwoDays,
          timeSlot: '03:00 PM',
          durationMinutes: 50,
          blocksTotal: 1,
          blocksCompleted: 0,
          status: 'scheduled'
        }
      ],
      activityLog: [
        {
          id: 'act_1',
          date: twoDaysAgo,
          timestamp: twoDaysAgo + 'T09:50:00',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_1',
          taskId: 'tsk_1',
          minutes: 50,
          mode: 'focus',
          groupId: null
        },
        {
          id: 'act_2',
          date: twoDaysAgo,
          timestamp: twoDaysAgo + 'T11:20:00',
          subjectId: 'sub_bio',
          chapterId: 'ch_bio_1',
          taskId: 'tsk_2',
          minutes: 50,
          mode: 'focus',
          groupId: null
        },
        {
          id: 'act_3',
          date: yesterday,
          timestamp: yesterday + 'T09:50:00',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_2',
          taskId: 'tsk_3',
          minutes: 50,
          mode: 'focus',
          groupId: null
        },
        {
          id: 'act_4',
          date: yesterday,
          timestamp: yesterday + 'T10:55:00',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_2',
          taskId: 'tsk_3',
          minutes: 50,
          mode: 'focus',
          groupId: 'grp_orgchem'
        },
        {
          id: 'act_5',
          date: today,
          timestamp: today + 'T10:30:00',
          subjectId: 'sub_orgchem',
          chapterId: 'ch_oc_3',
          taskId: 'tsk_5',
          minutes: 50,
          mode: 'focus',
          groupId: null
        }
      ],
      timerState: {
        activeTaskId: 'tsk_5',
        activeGroupId: 'grp_orgchem',
        mode: 'focus',
        status: 'idle',
        durationSeconds: 50 * 60,
        remainingSeconds: 50 * 60,
        lastTickAt: null
      },
      groups: buildDemoGroups()
    };
  }

  function buildFreshSetupData() {
    return {
      meta: {
        isSampleMode: false,
        user: {
          signedIn: false,
          name: 'Student',
          email: '',
          academicLevel: 'College / Uni',
          isDemoUser: true
        },
        lastUpdated: new Date().toISOString()
      },
      preferences: {
        studyDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        dailyHours: 2.0,
        focusMinutes: 25,
        breakMinutes: 5
      },
      subjects: [],
      tasks: [],
      activityLog: [],
      timerState: {
        activeTaskId: null,
        activeGroupId: null,
        mode: 'focus',
        status: 'idle',
        durationSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        lastTickAt: null
      },
      groups: buildDemoGroups()
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const sample = buildSampleData();
        save(sample);
        return sample;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.preferences) {
        const sample = buildSampleData();
        save(sample);
        return sample;
      }
      return parsed;
    } catch (e) {
      return buildSampleData();
    }
  }

  function save(data) {
    try {
      data.meta = data.meta || {};
      data.meta.lastUpdated = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Fail quietly if localStorage quota or private mode blocks writes
    }
  }

  function resetToSample() {
    const sample = buildSampleData();
    save(sample);
    return sample;
  }

  function startFreshPlan() {
    const current = load();
    const fresh = buildFreshSetupData();
    if (current && current.meta && current.meta.user && current.meta.user.signedIn) {
      fresh.meta.user = current.meta.user;
    }
    save(fresh);
    return fresh;
  }

  function getSubjectById(data, id) {
    return (data.subjects || []).find(function (s) {
      return s.id === id;
    }) || null;
  }

  function getChapterById(subject, chapterId) {
    if (!subject || !subject.chapters) return null;
    return subject.chapters.find(function (c) {
      return c.id === chapterId;
    }) || null;
  }

  window.StudyFlowStorage = {
    STORAGE_KEY: STORAGE_KEY,
    DAY_ORDER: DAY_ORDER,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    daysUntil: daysUntil,
    getDayKey: getDayKey,
    getWeekDates: getWeekDates,
    formatDateShort: formatDateShort,
    formatDateLong: formatDateLong,
    createId: createId,
    load: load,
    save: save,
    resetToSample: resetToSample,
    startFreshPlan: startFreshPlan,
    getSubjectById: getSubjectById,
    getChapterById: getChapterById
  };
})();
