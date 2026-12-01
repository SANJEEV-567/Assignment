document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var listEl = document.getElementById('groups-list');
  var countBadgeEl = document.getElementById('groups-count-badge');
  var joinInput = document.getElementById('invite-code-input');
  var joinErrorEl = document.getElementById('join-code-error');

  var createModal = document.getElementById('create-group-modal');
  var createForm = document.getElementById('create-group-form');
  var createError = document.getElementById('create-group-error');
  var newNameInput = document.getElementById('new-group-name');
  var newSubjectInput = document.getElementById('new-group-subject');
  var newHoursInput = document.getElementById('new-group-hours');

  function renderGroups() {
    var joined = (state.groups || []).filter(function (g) { return g.joined; });
    countBadgeEl.textContent = String(joined.length);

    if (joined.length === 0) {
      listEl.innerHTML =
        '<div class="empty-state">' +
          '<p class="section-heading">No study groups joined</p>' +
          '<p class="muted-text">Create a local demo group or join using invite code <code>BIO-3310</code>.</p>' +
        '</div>';
      return;
    }

    listEl.innerHTML = joined.map(function (grp) {
      var privacyLabel = grp.shareFocusBlocks ? 'Sharing focus totals' : 'Personal data private';
      return (
        '<article class="card group-card">' +
          '<div class="group-card__top">' +
            '<div>' +
              '<p class="eyebrow">' + StudyFlow.escapeHtml(grp.subject) + '</p>' +
              '<h3 class="section-heading">' + StudyFlow.escapeHtml(grp.name) + '</h3>' +
            '</div>' +
            '<span class="badge badge--neutral">Local demo</span>' +
          '</div>' +
          '<p class="small-text">' + grp.members.length + ' sample members • 🔒 ' + privacyLabel + '</p>' +
          '<div class="group-session-box">' +
            '<span class="small-text"><strong>Next planned block:</strong> ' + StudyFlow.escapeHtml(grp.nextSession.timeLabel) + '</span>' +
            '<span class="small-text">' + StudyFlow.escapeHtml(grp.nextSession.title) + ' (' + grp.nextSession.durationMinutes + ' min)</span>' +
          '</div>' +
          '<div class="group-card__footer">' +
            '<span class="small-text">Invite code: <code>' + StudyFlow.escapeHtml(grp.code) + '</code></span>' +
            '<button type="button" class="btn btn--secondary btn--sm" data-open-group="' + StudyFlow.escapeHtml(grp.id) + '">View group →</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-open-group]');
    if (!btn) return;
    state.activeGroupId = btn.getAttribute('data-open-group');
    StudyFlow.saveState(state);
    window.location.href = '../group-overview/index.html';
  });

  document.getElementById('btn-focus-join-code').addEventListener('click', function () {
    joinInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    joinInput.focus();
  });

  document.getElementById('btn-fill-sample-code').addEventListener('click', function () {
    joinInput.value = 'BIO-3310';
    joinInput.focus();
  });

  document.getElementById('join-code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var code = joinInput.value.trim().toUpperCase();
    if (code.length < 4) {
      joinErrorEl.textContent = 'Please enter a valid demo invite code (for example, BIO-3310).';
      joinErrorEl.classList.remove('hidden');
      joinInput.focus();
      return;
    }
    joinErrorEl.classList.add('hidden');

    var match = state.groups.find(function (g) { return g.code.toUpperCase() === code; });
    if (match) {
      match.joined = true;
      var hasYou = match.members.some(function (m) { return m.isYou; });
      if (!hasYou) {
        match.members.unshift({
          id: 'm-you',
          initials: (state.user.name || 'AM').slice(0, 2).toUpperCase(),
          name: state.user.name || 'Alex M.',
          isYou: true,
          status: 'Ready for local session',
          sessionsAttended: 0,
          contribution: 'Just joined (local demo)'
        });
      }
      state.activeGroupId = match.id;
      StudyFlow.saveState(state);
      renderGroups();
      StudyFlow.showToast('Joined "' + match.name + '" (local demo).');
      joinInput.value = '';
      return;
    }

    // Create a local demo group for custom valid codes
    var created = {
      id: StudyFlow.makeId('grp'),
      name: 'Study Circle (' + code + ')',
      subject: state.subjects[0] ? state.subjects[0].name : 'General Study',
      code: code,
      joined: true,
      isDemo: true,
      shareFocusBlocks: false,
      muted: false,
      weeklyTargetHours: 6,
      sharedGoalBlocks: 4,
      completedSharedBlocks: 0,
      coveredChapters: [{ title: 'Ch. 1 Getting Started', done: false }],
      nextSession: {
        title: 'Focused Study Block',
        timeLabel: 'Today, 5:00 PM',
        durationMinutes: state.preferences.focusMinutes === 50 ? 50 : 25,
        rsvp: true
      },
      members: [
        {
          id: 'm-you',
          initials: (state.user.name || 'AM').slice(0, 2).toUpperCase(),
          name: state.user.name || 'Alex M.',
          isYou: true,
          status: 'Ready for local session',
          sessionsAttended: 0,
          contribution: 'Joined via demo code'
        },
        {
          id: 'm-demo',
          initials: 'DM',
          name: 'Demo Peer',
          isYou: false,
          status: 'Sample member',
          sessionsAttended: 1,
          contribution: 'Sample participant'
        }
      ],
      demoWeeklyHours: [0, 0, 0, 0, 0, 0, 0],
      messages: [
        {
          id: StudyFlow.makeId('msg'),
          author: 'StudyFlow Demo',
          role: 'Local Guide',
          tag: 'Group Created',
          time: 'Just now',
          body: 'Joined local demo room with code ' + code + '. Personal data stays private on your device.',
          noteTitle: '',
          rsvpCount: 1,
          isDemo: true
        }
      ]
    };
    state.groups.unshift(created);
    state.activeGroupId = created.id;
    StudyFlow.saveState(state);
    renderGroups();
    joinInput.value = '';
    StudyFlow.showToast('Joined local demo group "' + created.name + '".');
  });

  document.getElementById('btn-open-create-group').addEventListener('click', function () {
    createError.classList.add('hidden');
    newNameInput.value = '';
    newSubjectInput.value = state.subjects[0] ? state.subjects[0].name : '';
    newHoursInput.value = 8;
    createModal.hidden = false;
    newNameInput.focus();
  });

  document.getElementById('btn-close-create-group').addEventListener('click', function () {
    createModal.hidden = true;
  });
  createModal.addEventListener('click', function (e) {
    if (e.target === createModal) createModal.hidden = true;
  });

  createForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var gName = newNameInput.value.trim();
    var gSubj = newSubjectInput.value.trim();
    var gHrs = parseInt(newHoursInput.value, 10) || 8;
    if (!gName || !gSubj) {
      createError.textContent = 'Please enter both a group name and a subject.';
      createError.classList.remove('hidden');
      return;
    }

    var code = gSubj.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 8999);
    var grp = {
      id: StudyFlow.makeId('grp'),
      name: gName,
      subject: gSubj,
      code: code,
      joined: true,
      isDemo: true,
      shareFocusBlocks: false,
      muted: false,
      weeklyTargetHours: gHrs,
      sharedGoalBlocks: 6,
      completedSharedBlocks: 0,
      coveredChapters: [{ title: 'Session 1 Plan', done: false }],
      nextSession: {
        title: gSubj + ' Focus Block',
        timeLabel: 'Today, 4:00 PM',
        durationMinutes: 50,
        rsvp: true
      },
      members: [
        {
          id: 'm-you',
          initials: (state.user.name || 'AM').slice(0, 2).toUpperCase(),
          name: state.user.name || 'Alex M.',
          isYou: true,
          status: 'Group creator (local demo)',
          sessionsAttended: 0,
          contribution: 'Organizer'
        }
      ],
      demoWeeklyHours: [0, 0, 0, 0, 0, 0, 0],
      messages: [
        {
          id: StudyFlow.makeId('msg'),
          author: state.user.name || 'Alex M.',
          role: 'You',
          tag: 'Group Created',
          time: 'Just now',
          body: 'Created local demo group "' + gName + '". Share code ' + code + ' in this demo.',
          noteTitle: '',
          rsvpCount: 1,
          isDemo: true
        }
      ]
    };

    state.groups.unshift(grp);
    state.activeGroupId = grp.id;
    state.isSampleData = false;
    StudyFlow.saveState(state);
    createModal.hidden = true;
    renderGroups();
    StudyFlow.showToast('Demo group "' + gName + '" created.');
  });

  renderGroups();
});
