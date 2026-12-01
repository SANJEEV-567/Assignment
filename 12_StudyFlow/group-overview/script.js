document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  function render() {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp || !grp.joined) {
      document.getElementById('overview-main').innerHTML =
        '<div class="empty-state">' +
          '<h2 class="section-heading">No active study group</h2>' +
          '<p class="muted-text">Join or create a local demo group to view its overview.</p>' +
          '<a href="../study-groups/index.html" class="btn btn--primary">Browse study groups</a>' +
        '</div>';
      return;
    }

    document.getElementById('grp-subject-label').textContent = grp.subject;
    document.getElementById('grp-name-label').textContent = grp.name;
    document.getElementById('grp-meta-label').textContent =
      'Private demo cohort • ' + grp.members.length + ' sample members';

    document.getElementById('grp-privacy-status').textContent = grp.shareFocusBlocks
      ? 'Focus block counts are shared with this demo group.'
      : 'Focus block sharing is currently OFF.';

    document.getElementById('session-duration-badge').textContent = (grp.nextSession.durationMinutes || 50) + ' min';
    document.getElementById('next-session-title').textContent = grp.nextSession.title;
    document.getElementById('next-session-time').textContent = grp.nextSession.timeLabel;

    var totalBlocks = Math.max(1, grp.sharedGoalBlocks || 8);
    var doneBlocks = Math.min(totalBlocks, grp.completedSharedBlocks || 0);
    var pct = Math.round((doneBlocks / totalBlocks) * 100);

    document.getElementById('goals-pct-badge').textContent = pct + '%';
    var prog = document.getElementById('goals-progress-bar');
    prog.max = totalBlocks;
    prog.value = doneBlocks;
    document.getElementById('goals-done-text').textContent = doneBlocks + ' of ' + totalBlocks + ' completed';
    document.getElementById('goals-left-text').textContent = Math.max(0, totalBlocks - doneBlocks) + ' remaining';

    document.getElementById('covered-chapters-row').innerHTML = (grp.coveredChapters || []).map(function (c) {
      return '<span class="badge ' + (c.done ? 'badge--success' : 'badge--neutral') + '">' +
        (c.done ? '✓ ' : '○ ') + StudyFlow.escapeHtml(c.title) + '</span>';
    }).join('');

    document.getElementById('members-list').innerHTML = grp.members.map(function (m) {
      return (
        '<div class="member-row">' +
          '<div class="member-left">' +
            '<span class="avatar-circle ' + (m.isYou ? 'avatar-circle--you' : '') + '">' + StudyFlow.escapeHtml(m.initials) + '</span>' +
            '<div>' +
              '<p class="section-heading">' + StudyFlow.escapeHtml(m.name) + (m.isYou ? ' <span class="badge badge--primary">You</span>' : '') + '</p>' +
              '<p class="small-text">' + StudyFlow.escapeHtml(m.status) + '</p>' +
            '</div>' +
          '</div>' +
          '<span class="small-text">' + m.sessionsAttended + ' blocks</span>' +
        '</div>'
      );
    }).join('');

    document.getElementById('grp-invite-code').textContent = grp.code;

    var recent = (grp.messages || []).slice(0, 2);
    document.getElementById('recent-activity-list').innerHTML = recent.length
      ? recent.map(function (msg) {
          return (
            '<div class="activity-item">' +
              '<p class="small-text"><strong>' + StudyFlow.escapeHtml(msg.author) + '</strong> • ' + StudyFlow.escapeHtml(msg.time) + '</p>' +
              '<p class="small-text">' + StudyFlow.escapeHtml(msg.body) + '</p>' +
            '</div>'
          );
        }).join('')
      : '<p class="small-text">No recent updates yet.</p>';

    document.getElementById('btn-toggle-mute').textContent = grp.muted ? '🔕 Updates muted' : '🔔 Updates on';
  }

  document.getElementById('btn-toggle-privacy').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    grp.shareFocusBlocks = !grp.shareFocusBlocks;
    StudyFlow.saveState(state);
    render();
    StudyFlow.showToast(grp.shareFocusBlocks ? 'Sharing local focus totals with demo group.' : 'Personal focus data set to private.');
  });

  document.getElementById('btn-start-group-session').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    state.activeSessionContext = {
      mode: 'group',
      taskId: null,
      subjectId: null,
      chapterId: null,
      groupId: grp.id
    };
    StudyFlow.saveState(state);
    window.location.href = '../group-session/index.html';
  });

  document.getElementById('btn-copy-code').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(grp.code).catch(function () {});
    }
    StudyFlow.showToast('Demo invite code "' + grp.code + '" copied.');
  });

  document.getElementById('btn-toggle-mute').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    grp.muted = !grp.muted;
    StudyFlow.saveState(state);
    render();
    StudyFlow.showToast(grp.muted ? 'Demo group updates muted.' : 'Demo group updates enabled.');
  });

  var leaveConfirmPending = false;
  document.getElementById('btn-leave-group').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    if (!leaveConfirmPending) {
      leaveConfirmPending = true;
      this.textContent = 'Tap again to leave';
      StudyFlow.showToast('Tap "Leave group" again to confirm.');
      return;
    }
    grp.joined = false;
    StudyFlow.saveState(state);
    window.location.href = '../study-groups/index.html';
  });

  var goalsModal = document.getElementById('goals-modal');
  var blocksInput = document.getElementById('goal-blocks-input');
  var hoursInput = document.getElementById('goal-hours-input');

  document.getElementById('btn-edit-goals').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    blocksInput.value = grp.sharedGoalBlocks || 8;
    hoursInput.value = grp.weeklyTargetHours || 12;
    goalsModal.hidden = false;
    blocksInput.focus();
  });

  document.getElementById('btn-close-goals').addEventListener('click', function () { goalsModal.hidden = true; });
  goalsModal.addEventListener('click', function (e) { if (e.target === goalsModal) goalsModal.hidden = true; });

  document.getElementById('goals-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    grp.sharedGoalBlocks = Math.max(1, parseInt(blocksInput.value, 10) || 8);
    grp.weeklyTargetHours = Math.max(1, parseInt(hoursInput.value, 10) || 12);
    StudyFlow.saveState(state);
    goalsModal.hidden = true;
    render();
    StudyFlow.showToast('Group goals updated.');
  });

  render();
});
