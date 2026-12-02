/**
 * StudyFlow Study Groups Module (Simulated Local Demo)
 * Handles: groups.html, group-overview.html, group-progress.html, group-updates.html
 * Personal study plans remain private by default; group data stays strictly in localStorage.
 */
(function () {
  const S = window.StudyFlowStorage;
  const N = window.StudyFlowNav;

  function getActiveGroup(data) {
    const groups = (data.groups && data.groups.list) || [];
    const joined = groups.filter(function (g) { return g.joined; });
    if (!joined.length) return null;
    const active = joined.find(function (g) { return g.id === data.groups.activeGroupId; });
    return active || joined[0];
  }

  function renderNoJoinedGroupState(container) {
    container.innerHTML =
      '<div class="card">' +
        '<h2>No active demo group selected</h2>' +
        '<p class="text-secondary mb-2">Join a local demo group or create one from Study Groups to view its overview, progress, and updates.</p>' +
        '<a href="groups.html" class="btn btn--primary">Browse Study Groups &rarr;</a>' +
      '</div>';
  }

  function setActiveGroup(data, groupId) {
    data.groups.activeGroupId = groupId;
    if (data.timerState) {
      data.timerState.activeGroupId = groupId;
    }
    S.save(data);
  }

  function renderGroupSelectorBar(data, currentGroup) {
    const slot = document.getElementById('group-switcher-slot');
    if (!slot) return;
    const joined = (data.groups.list || []).filter(function (g) { return g.joined; });
    if (joined.length <= 1) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML =
      '<div class="chip-scroll mb-2">' +
        joined
          .map(function (g) {
            const active = currentGroup && g.id === currentGroup.id ? ' is-active' : '';
            return '<button type="button" class="filter-chip' + active + '" data-switch-group="' + g.id + '">' + N.escapeHtml(g.name) + '</button>';
          })
          .join('') +
      '</div>';
    slot.querySelectorAll('[data-switch-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveGroup(data, btn.getAttribute('data-switch-group'));
        window.location.reload();
      });
    });
  }

  /* =========================================================
   * 1. STUDY GROUPS LIST (pages/groups.html)
   * ========================================================= */
  function initGroupsListPage() {
    const data = S.load();
    const listEl = document.getElementById('groups-active-list');
    const countBadge = document.getElementById('groups-count-badge');
    const joinForm = document.getElementById('join-code-form');
    const codeInput = document.getElementById('join-code-input');
    const joinError = document.getElementById('join-code-error');

    const createModal = document.getElementById('create-group-modal');
    const createForm = document.getElementById('create-group-form');
    const grpNameInput = document.getElementById('grp-name-input');
    const grpSubjectInput = document.getElementById('grp-subject-input');
    const grpGoalInput = document.getElementById('grp-goal-input');
    const grpCreateError = document.getElementById('grp-create-error');

    function render() {
      const joined = (data.groups.list || []).filter(function (g) { return g.joined; });
      if (countBadge) countBadge.textContent = String(joined.length);

      if (!joined.length) {
        listEl.innerHTML =
          '<div class="card card--subtle"><p class="text-secondary mb-0">You have not joined any demo groups yet. Create one or enter demo code <strong>554210</strong> below.</p></div>';
        return;
      }

      listEl.innerHTML = joined
        .map(function (g) {
          const accent = g.color === 'teal' ? 'card--accent-teal' : (g.color === 'amber' ? 'card--accent-amber' : 'card--accent-purple');
          return (
            '<article class="card ' + accent + '">' +
              '<div class="row-between mb-1">' +
                '<span class="pill pill--purple">' + N.escapeHtml(g.subjectTag) + '</span>' +
                '<span class="pill pill--teal">Local Demo &bull; ' + g.members.length + ' members</span>' +
              '</div>' +
              '<h3 class="mb-1">' + N.escapeHtml(g.name) + '</h3>' +
              '<div class="card card--subtle mb-2" style="padding:0.75rem 0.9rem;">' +
                '<div class="text-xs fw-700 text-muted">NEXT SCHEDULED SESSION</div>' +
                '<div class="text-sm fw-600">' + N.escapeHtml(g.nextSession.dateLabel + ', ' + g.nextSession.timeLabel) + ' &bull; ' + N.escapeHtml(g.nextSession.title) + ' (' + g.nextSession.durationMinutes + ' min)</div>' +
              '</div>' +
              '<div class="row-between">' +
                '<span class="text-xs text-muted">Room code: <code>' + N.escapeHtml(g.code) + '</code></span>' +
                '<button type="button" class="btn btn--soft btn--sm" data-open-group="' + g.id + '">View group &rarr;</button>' +
              '</div>' +
            '</article>'
          );
        })
        .join('');

      listEl.querySelectorAll('[data-open-group]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setActiveGroup(data, btn.getAttribute('data-open-group'));
          window.location.href = 'group-overview.html';
        });
      });
    }

    if (joinForm) {
      joinForm.addEventListener('submit', function (e) {
        e.preventDefault();
        joinError.textContent = '';
        const code = (codeInput.value || '').trim();
        if (!/^\d{6}$/.test(code)) {
          joinError.textContent = 'Please enter a 6-digit demo room code (e.g., 554210).';
          codeInput.focus();
          return;
        }
        const match = (data.groups.list || []).find(function (g) { return g.code === code; });
        if (!match) {
          joinError.textContent = 'No local demo group matches code ' + code + '. Try 554210, 482182, or 319447.';
          codeInput.focus();
          return;
        }
        match.joined = true;
        const youName = (data.meta && data.meta.user && data.meta.user.name) || 'Alex M.';
        if (!match.members.some(function (m) { return m.isYou; })) {
          match.members.unshift({
            id: S.createId('m'),
            initials: N.getInitials(youName),
            name: youName + ' (You)',
            isYou: true,
            status: 'Joined local demo',
            sessionsAttended: 0,
            contribution: 'Just joined'
          });
        }
        setActiveGroup(data, match.id);
        codeInput.value = '';
        render();
        N.showToast('Joined ' + match.name + ' (local demo).');
      });
    }

    document.querySelectorAll('[data-open-create-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        grpCreateError.textContent = '';
        grpNameInput.value = '';
        grpSubjectInput.value = '';
        grpGoalInput.value = '8';
        createModal.classList.add('is-open');
        grpNameInput.focus();
      });
    });

    const closeCreate = document.getElementById('create-group-close');
    if (closeCreate) closeCreate.addEventListener('click', function () { createModal.classList.remove('is-open'); });

    if (createForm) {
      createForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = (grpNameInput.value || '').trim();
        const subject = (grpSubjectInput.value || '').trim() || 'GENERAL STUDY';
        const goalHrs = Math.max(1, Number(grpGoalInput.value) || 8);
        if (!name) {
          grpCreateError.textContent = 'Please enter a group name.';
          grpNameInput.focus();
          return;
        }
        const youName = (data.meta && data.meta.user && data.meta.user.name) || 'Alex M.';
        const randomCode = String(Math.floor(100000 + Math.random() * 900000));
        const newGroup = {
          id: S.createId('grp'),
          name: name,
          subjectTag: subject.toUpperCase(),
          code: randomCode,
          color: 'purple',
          isDemo: true,
          joined: true,
          muted: false,
          privacyShareBlocks: false,
          nextSession: {
            title: 'First Focus Session',
            dateLabel: 'Today',
            timeLabel: '5:00 PM',
            durationMinutes: (data.preferences && data.preferences.focusMinutes) || 25
          },
          weeklyGoalHours: goalHrs,
          completedGroupHours: 0,
          sharedChapters: [{ label: 'Session 1 Goal', done: false }],
          weeklyHoursByDay: { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 },
          members: [
            {
              id: S.createId('m'),
              initials: N.getInitials(youName),
              name: youName + ' (You)',
              isYou: true,
              status: 'Group creator (Local demo)',
              sessionsAttended: 0,
              contribution: 'Goals: Ready'
            }
          ],
          updates: [
            {
              id: S.createId('upd'),
              author: youName,
              role: 'Coordinator',
              isYou: true,
              tag: 'Study Plan Shared',
              timestampLabel: 'Just now',
              text: 'Created local demo study group "' + name + '". Personal tasks remain private.',
              rsvpCount: 1,
              rsvpByYou: true,
              attachment: null
            }
          ]
        };
        data.groups.list.unshift(newGroup);
        setActiveGroup(data, newGroup.id);
        createModal.classList.remove('is-open');
        render();
        N.showToast('Created demo group "' + name + '" (code: ' + randomCode + ').');
      });
    }

    render();
  }

  /* =========================================================
   * 2. GROUP OVERVIEW (pages/group-overview.html)
   * ========================================================= */
  function initGroupOverviewPage() {
    const data = S.load();
    const group = getActiveGroup(data);
    const container = document.getElementById('group-overview-content');
    if (!container) return;
    if (!group) {
      renderNoJoinedGroupState(container);
      return;
    }

    renderGroupSelectorBar(data, group);

    const pct = Math.min(100, Math.round((group.completedGroupHours / Math.max(1, group.weeklyGoalHours)) * 100));

    container.innerHTML =
      '<div class="card mb-2">' +
        '<div class="row-between mb-1">' +
          '<span class="pill pill--purple">' + N.escapeHtml(group.subjectTag) + '</span>' +
          '<span class="pill pill--teal">Private &bull; ' + group.members.length + ' members (Local Demo)</span>' +
        '</div>' +
        '<h1>' + N.escapeHtml(group.name) + '</h1>' +
        '<div class="banner banner--info mb-2">' +
          '<span><strong>Privacy &amp; Demo Notice:</strong> Personal study plans and grades stay private on your device. Group activity shown here is local demo content and does not sync across users or devices.</span>' +
        '</div>' +
        '<div class="row-wrap">' +
          '<a href="group-overview.html" class="btn btn--primary btn--sm">Overview</a>' +
          '<a href="group-session.html?groupId=' + encodeURIComponent(group.id) + '" class="btn btn--soft btn--sm">Live Session</a>' +
          '<a href="group-progress.html" class="btn btn--outline btn--sm">Progress</a>' +
          '<a href="group-updates.html" class="btn btn--outline btn--sm">Messages</a>' +
        '</div>' +
      '</div>' +

      '<div class="grid-split">' +
        '<div class="stack">' +
          '<section class="card card--highlight">' +
            '<div class="row-between mb-1">' +
              '<span class="pill pill--purple">Focus Block &bull; ' + group.nextSession.durationMinutes + ' min</span>' +
              '<span class="text-xs fw-700 text-teal">' + N.escapeHtml(group.nextSession.dateLabel + ' at ' + group.nextSession.timeLabel) + '</span>' +
            '</div>' +
            '<h2>' + N.escapeHtml(group.nextSession.title) + '</h2>' +
            '<p class="text-sm text-secondary mb-2">Run a local focus timer linked to this session.</p>' +
            '<a href="group-session.html?groupId=' + encodeURIComponent(group.id) + '" class="btn btn--primary btn--block">Start Focus Session</a>' +
          '</section>' +

          '<section class="card">' +
            '<div class="row-between mb-1">' +
              '<h2 class="mb-0">Weekly shared goals</h2>' +
              '<span class="text-sm fw-700 text-primary">' + pct + '%</span>' +
            '</div>' +
            '<p class="text-sm text-secondary mb-1">' + group.completedGroupHours + ' of ' + group.weeklyGoalHours + ' focus hours together</p>' +
            '<div class="progress-track mb-2"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
            '<div class="row-wrap mb-2">' +
              group.sharedChapters.map(function (ch) {
                return '<span class="pill ' + (ch.done ? 'pill--teal' : 'pill--neutral') + '">' + (ch.done ? '&#10003; ' : '') + N.escapeHtml(ch.label) + '</span>';
              }).join('') +
            '</div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn--outline btn--sm" id="edit-group-goal-btn">Edit group goal</button>' +
              '<span class="text-xs text-muted">Room code: <strong>' + N.escapeHtml(group.code) + '</strong></span>' +
              '<button type="button" class="btn btn--ghost btn--sm" id="copy-room-code-btn">Copy code</button>' +
            '</div>' +
            '<form id="edit-goal-form" class="card card--subtle mt-2 hidden">' +
              '<div class="field mb-1">' +
                '<label for="grp-goal-edit-input" class="field__label">Weekly shared hours target</label>' +
                '<input id="grp-goal-edit-input" type="number" min="1" max="40" class="input" value="' + group.weeklyGoalHours + '">' +
              '</div>' +
              '<div class="row-wrap">' +
                '<button type="submit" class="btn btn--primary btn--sm">Save goal</button>' +
                '<button type="button" class="btn btn--outline btn--sm" id="cancel-goal-edit">Cancel</button>' +
              '</div>' +
            '</form>' +
          '</section>' +
        '</div>' +

        '<div class="stack">' +
          '<section class="card">' +
            '<div class="row-between mb-2">' +
              '<h2 class="mb-0">Members &amp; participation (' + group.members.length + ')</h2>' +
              '<span class="pill pill--neutral">Simulated Demo</span>' +
            '</div>' +
            '<label class="checkbox-row mb-2">' +
              '<input type="checkbox" id="privacy-share-toggle"' + (group.privacyShareBlocks ? ' checked' : '') + '>' +
              '<span class="text-sm">Share only my completed focus block count with this demo group (keep personal tasks &amp; grades private)</span>' +
            '</label>' +
            '<div class="stack">' +
              group.members.map(function (m) {
                return (
                  '<div class="card card--subtle" style="padding:0.75rem 0.9rem;">' +
                    '<div class="row-between">' +
                      '<div class="row-wrap">' +
                        '<span class="avatar-badge ' + (m.isYou ? '' : 'avatar-badge--teal') + '">' + N.escapeHtml(m.initials) + '</span>' +
                        '<div>' +
                          '<div class="fw-700 text-sm">' + N.escapeHtml(m.name) + '</div>' +
                          '<div class="text-xs text-muted">' + N.escapeHtml(m.status) + '</div>' +
                        '</div>' +
                      '</div>' +
                      '<span class="text-xs fw-600 text-secondary">' + m.sessionsAttended + ' sessions</span>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="card">' +
            '<div class="row-between mb-1">' +
              '<h2 class="mb-0">Recent updates</h2>' +
              '<a href="group-updates.html" class="text-sm fw-600">View all &rarr;</a>' +
            '</div>' +
            '<div class="stack">' +
              group.updates.slice(0, 2).map(function (u) {
                return (
                  '<div class="card card--subtle" style="padding:0.75rem 0.9rem;">' +
                    '<div class="text-xs fw-700 text-primary">' + N.escapeHtml(u.author) + ' &bull; ' + N.escapeHtml(u.timestampLabel) + '</div>' +
                    '<div class="text-sm">' + N.escapeHtml(u.text) + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
            '<div class="mt-2">' +
              '<button type="button" class="btn btn--danger-outline btn--sm" id="leave-group-btn">Leave group</button>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>';

    document.getElementById('copy-room-code-btn').addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(group.code).catch(function () {});
      }
      N.showToast('Room code ' + group.code + ' copied.');
    });

    const editForm = document.getElementById('edit-goal-form');
    document.getElementById('edit-group-goal-btn').addEventListener('click', function () {
      editForm.classList.toggle('hidden');
    });
    document.getElementById('cancel-goal-edit').addEventListener('click', function () {
      editForm.classList.add('hidden');
    });
    editForm.addEventListener('submit', function (e) {
      e.preventDefault();
      group.weeklyGoalHours = Math.max(1, Number(document.getElementById('grp-goal-edit-input').value) || 8);
      S.save(data);
      N.showToast('Group weekly goal updated.');
      initGroupOverviewPage();
    });

    document.getElementById('privacy-share-toggle').addEventListener('change', function (e) {
      group.privacyShareBlocks = e.target.checked;
      S.save(data);
      N.showToast(group.privacyShareBlocks ? 'Sharing focus block count in demo group.' : 'Personal focus activity hidden from group.');
    });

    document.getElementById('leave-group-btn').addEventListener('click', function () {
      group.joined = false;
      S.save(data);
      N.showToast('Left ' + group.name + '.');
      window.location.href = 'groups.html';
    });
  }

  /* =========================================================
   * 3. GROUP PROGRESS (pages/group-progress.html)
   * ========================================================= */
  function initGroupProgressPage() {
    const data = S.load();
    const group = getActiveGroup(data);
    const container = document.getElementById('group-progress-content');
    if (!container) return;
    if (!group) {
      renderNoJoinedGroupState(container);
      return;
    }

    renderGroupSelectorBar(data, group);

    const pct = Math.min(100, Math.round((group.completedGroupHours / Math.max(1, group.weeklyGoalHours)) * 100));
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const vals = days.map(function (d) { return (group.weeklyHoursByDay && group.weeklyHoursByDay[d]) || 0; });
    const maxVal = Math.max(3, ...vals);

    container.innerHTML =
      '<div class="banner banner--info">' +
        '<span><strong>Local Demo Group Progress:</strong> Group milestones and member contributions below are simulated locally. Your personal tasks and grades remain private.</span>' +
      '</div>' +

      '<div class="grid-split">' +
        '<div class="stack">' +
          '<section class="card">' +
            '<div class="row-between mb-1">' +
              '<h2 class="mb-0">Shared Group Goal</h2>' +
              '<span class="pill pill--purple">' + group.weeklyGoalHours + 'h Target</span>' +
            '</div>' +
            '<p class="mb-1"><strong style="font-size:1.75rem; color:var(--sf-primary);">' + group.completedGroupHours + '</strong> of ' + group.weeklyGoalHours + ' focus hours together (' + pct + '%)</p>' +
            '<div class="progress-track mb-2"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
            '<div class="row-wrap">' +
              group.sharedChapters.map(function (c) {
                return '<span class="pill ' + (c.done ? 'pill--teal' : 'pill--neutral') + '">' + (c.done ? '&#10003; ' : '') + N.escapeHtml(c.label) + '</span>';
              }).join('') +
            '</div>' +
          '</section>' +

          '<section class="card">' +
            '<div class="row-between mb-1">' +
              '<h2 class="mb-0">Weekly Rhythm</h2>' +
              '<span class="text-xs text-muted">Combined group demo hours</span>' +
            '</div>' +
            '<div class="bar-chart bar-chart--6">' +
              days.map(function (d) {
                const h = (group.weeklyHoursByDay && group.weeklyHoursByDay[d]) || 0;
                const heightPct = h > 0 ? Math.max(14, Math.round((h / maxVal) * 100)) : 10;
                return (
                  '<div class="bar-col">' +
                    '<span class="bar-col__value">' + (h > 0 ? h.toFixed(1) + 'h' : 'Plan') + '</span>' +
                    '<div class="bar-col__bar' + (h > 0 ? '' : ' bar-col__bar--planned') + '" style="height:' + heightPct + '%;"></div>' +
                    '<span class="bar-col__label">' + d + '</span>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</section>' +
        '</div>' +

        '<div class="stack">' +
          '<section class="card">' +
            '<div class="row-between mb-2">' +
              '<h2 class="mb-0">Member participation</h2>' +
              '<span class="pill pill--teal">Private by default</span>' +
            '</div>' +
            '<div class="stack">' +
              group.members.map(function (m) {
                return (
                  '<div class="card card--subtle" style="padding:0.85rem;">' +
                    '<div class="row-between">' +
                      '<div class="row-wrap">' +
                        '<span class="avatar-badge ' + (m.isYou ? '' : 'avatar-badge--teal') + '">' + N.escapeHtml(m.initials) + '</span>' +
                        '<div>' +
                          '<div class="fw-700 text-sm">' + N.escapeHtml(m.name) + '</div>' +
                          '<div class="text-xs text-muted">' + m.sessionsAttended + ' demo sessions attended</div>' +
                        '</div>' +
                      '</div>' +
                      '<span class="pill pill--neutral">' + N.escapeHtml(m.contribution) + '</span>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</section>' +

          '<div class="row-wrap">' +
            '<a href="planner.html" class="btn btn--primary">View Today’s Plan</a>' +
            '<a href="group-overview.html" class="btn btn--outline">Back to Group Overview</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* =========================================================
   * 4. GROUP MESSAGES & UPDATES (pages/group-updates.html)
   * ========================================================= */
  function initGroupUpdatesPage() {
    const data = S.load();
    const group = getActiveGroup(data);
    const headerEl = document.getElementById('updates-group-header');
    const timelineEl = document.getElementById('updates-timeline');
    const form = document.getElementById('update-post-form');
    const input = document.getElementById('update-post-input');
    const errorEl = document.getElementById('update-post-error');
    const muteToggle = document.getElementById('updates-mute-toggle');
    const noteModal = document.getElementById('note-preview-modal');
    const noteTitle = document.getElementById('note-preview-title');
    const noteBody = document.getElementById('note-preview-body');

    if (!group) {
      if (timelineEl) renderNoJoinedGroupState(timelineEl);
      return;
    }
    renderGroupSelectorBar(data, group);

    if (headerEl) {
      headerEl.innerHTML =
        '<div class="row-between">' +
          '<div>' +
            '<span class="pill pill--teal mb-1">Local Demo Group Space</span>' +
            '<h1 class="mb-0">' + N.escapeHtml(group.name) + '</h1>' +
          '</div>' +
          '<a href="group-overview.html" class="btn btn--outline btn--sm">&larr; Group overview</a>' +
        '</div>';
    }

    if (muteToggle) {
      muteToggle.checked = !!group.muted;
      muteToggle.addEventListener('change', function () {
        group.muted = muteToggle.checked;
        S.save(data);
        N.showToast(group.muted ? 'Local group alerts muted.' : 'Local group alerts enabled.');
      });
    }

    function renderUpdates() {
      timelineEl.innerHTML = (group.updates || [])
        .map(function (u) {
          const accent = u.isYou ? 'card--accent-teal' : 'card--accent-purple';
          return (
            '<article class="card ' + accent + '">' +
              '<div class="row-between mb-1">' +
                '<div class="row-wrap">' +
                  '<strong>' + N.escapeHtml(u.author) + '</strong>' +
                  '<span class="pill pill--purple">' + N.escapeHtml(u.role) + '</span>' +
                  '<span class="text-xs text-muted">' + N.escapeHtml(u.timestampLabel) + '</span>' +
                '</div>' +
                '<span class="pill pill--neutral">' + N.escapeHtml(u.tag) + '</span>' +
              '</div>' +
              '<p class="mb-2">' + N.escapeHtml(u.text) + '</p>' +
              (u.attachment
                ? '<div class="card card--subtle mb-2" style="padding:0.65rem 0.85rem;">' +
                    '<div class="row-between">' +
                      '<span class="text-sm fw-600">' + N.escapeHtml(u.attachment.name) + '</span>' +
                      '<button type="button" class="btn btn--soft btn--sm" data-view-note="' + u.id + '">View notes</button>' +
                    '</div>' +
                  '</div>'
                : '') +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn--sm ' + (u.rsvpByYou ? 'btn--soft' : 'btn--outline') + '" data-rsvp="' + u.id + '">' +
                  (u.rsvpByYou ? '&#10003; Attending (' + u.rsvpCount + ')' : 'RSVP (' + u.rsvpCount + ')') +
                '</button>' +
              '</div>' +
            '</article>'
          );
        })
        .join('');

      timelineEl.querySelectorAll('[data-rsvp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const upd = group.updates.find(function (x) { return x.id === btn.getAttribute('data-rsvp'); });
          if (!upd) return;
          upd.rsvpByYou = !upd.rsvpByYou;
          upd.rsvpCount += upd.rsvpByYou ? 1 : -1;
          S.save(data);
          renderUpdates();
        });
      });

      timelineEl.querySelectorAll('[data-view-note]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const upd = group.updates.find(function (x) { return x.id === btn.getAttribute('data-view-note'); });
          if (!upd || !upd.attachment) return;
          noteTitle.textContent = upd.attachment.name;
          noteBody.textContent = upd.attachment.preview;
          noteModal.classList.add('is-open');
        });
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const text = (input.value || '').trim();
        if (!text) {
          errorEl.textContent = 'Please write a short update before posting.';
          input.focus();
          return;
        }
        errorEl.textContent = '';
        const youName = (data.meta && data.meta.user && data.meta.user.name) || 'Alex M.';
        group.updates.unshift({
          id: S.createId('upd'),
          author: youName,
          role: 'You',
          isYou: true,
          tag: 'Local Update',
          timestampLabel: 'Just now',
          text: text,
          rsvpCount: 1,
          rsvpByYou: true,
          attachment: null
        });
        S.save(data);
        input.value = '';
        renderUpdates();
        N.showToast('Update posted to local demo group.');
      });
    }

    const noteClose = document.getElementById('note-preview-close');
    if (noteClose) noteClose.addEventListener('click', function () { noteModal.classList.remove('is-open'); });

    const leaveBtn = document.getElementById('updates-leave-btn');
    if (leaveBtn) {
      leaveBtn.addEventListener('click', function () {
        group.joined = false;
        S.save(data);
        window.location.href = 'groups.html';
      });
    }

    renderUpdates();
  }

  window.StudyFlowGroups = {
    initGroupsListPage: initGroupsListPage,
    initGroupOverviewPage: initGroupOverviewPage,
    initGroupProgressPage: initGroupProgressPage,
    initGroupUpdatesPage: initGroupUpdatesPage
  };
})();
