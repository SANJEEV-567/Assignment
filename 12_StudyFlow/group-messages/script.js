document.addEventListener('DOMContentLoaded', function () {
  StudyFlow.mountAccountModal();
  var state = StudyFlow.loadState();

  var timelineEl = document.getElementById('timeline-list');
  var publishForm = document.getElementById('publish-form');
  var publishInput = document.getElementById('publish-input');
  var publishError = document.getElementById('publish-error');
  var noteModal = document.getElementById('note-modal');
  var noteTitleEl = document.getElementById('note-modal-title');
  var noteBodyEl = document.getElementById('note-modal-body');

  function render() {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp || !grp.joined) {
      document.getElementById('messages-main').innerHTML =
        '<div class="empty-state">' +
          '<h2 class="section-heading">No active group</h2>' +
          '<a href="../study-groups/index.html" class="btn btn--primary">Browse study groups</a>' +
        '</div>';
      return;
    }

    document.getElementById('msg-group-name').textContent = grp.name;
    document.getElementById('msg-group-members').textContent =
      grp.members.length + ' sample members • Local demo feed';

    var msgs = grp.messages || [];
    document.getElementById('updates-count-badge').textContent =
      msgs.length + ' Update' + (msgs.length === 1 ? '' : 's');

    document.getElementById('btn-header-mute').textContent = grp.muted ? '🔕' : '🔔';
    document.getElementById('mute-state-label').textContent = grp.muted ? 'Muted' : 'Updates on';

    if (msgs.length === 0) {
      timelineEl.innerHTML =
        '<div class="empty-state"><p class="muted-text">No updates posted yet.</p></div>';
      return;
    }

    timelineEl.innerHTML = msgs.map(function (msg) {
      var initials = msg.author.split(' ').map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
      var isMilestone = msg.tag === 'Milestone Completed';
      var rsvpBtn = msg.tag === 'Session Update'
        ? '<button type="button" class="btn btn--secondary btn--sm" data-rsvp-id="' + StudyFlow.escapeHtml(msg.id) + '">' +
            (msg.userRsvped ? '✓ Attending (' + msg.rsvpCount + ')' : 'RSVP (' + msg.rsvpCount + ' attending)') +
          '</button>'
        : '';

      var noteBtn = msg.noteTitle
        ? '<div class="note-attachment">' +
            '<span class="small-text">📄 ' + StudyFlow.escapeHtml(msg.noteTitle) + '</span>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-view-note="' + StudyFlow.escapeHtml(msg.id) + '">View note</button>' +
          '</div>'
        : '';

      return (
        '<article class="card update-card ' + (isMilestone ? 'update-card--milestone' : '') + '">' +
          '<div class="update-card__header">' +
            '<div class="update-author">' +
              '<span class="avatar-circle">' + StudyFlow.escapeHtml(initials) + '</span>' +
              '<div>' +
                '<p class="section-heading">' + StudyFlow.escapeHtml(msg.author) +
                  ' <span class="badge badge--neutral">' + StudyFlow.escapeHtml(msg.role) + '</span>' +
                '</p>' +
                '<p class="small-text">' + StudyFlow.escapeHtml(msg.time) + '</p>' +
              '</div>' +
            '</div>' +
            '<span class="badge ' + (isMilestone ? 'badge--success' : 'badge--primary') + '">' + StudyFlow.escapeHtml(msg.tag) + '</span>' +
          '</div>' +
          '<p class="muted-text">' + StudyFlow.escapeHtml(msg.body) + '</p>' +
          noteBtn +
          rsvpBtn +
        '</article>'
      );
    }).join('');
  }

  timelineEl.addEventListener('click', function (e) {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;

    var rsvpBtn = e.target.closest('[data-rsvp-id]');
    if (rsvpBtn) {
      var id = rsvpBtn.getAttribute('data-rsvp-id');
      var msg = grp.messages.find(function (m) { return m.id === id; });
      if (!msg) return;
      msg.userRsvped = !msg.userRsvped;
      msg.rsvpCount = Math.max(0, (msg.rsvpCount || 0) + (msg.userRsvped ? 1 : -1));
      StudyFlow.saveState(state);
      render();
      StudyFlow.showToast(msg.userRsvped ? 'RSVP confirmed (local demo).' : 'RSVP removed.');
      return;
    }

    var noteBtn = e.target.closest('[data-view-note]');
    if (noteBtn) {
      var nid = noteBtn.getAttribute('data-view-note');
      var noteMsg = grp.messages.find(function (m) { return m.id === nid; });
      if (!noteMsg) return;
      noteTitleEl.textContent = noteMsg.noteTitle || 'Sample Note';
      noteBodyEl.textContent = noteMsg.noteBody || 'Sample chapter review note stored locally for demo preview.';
      noteModal.hidden = false;
    }
  });

  document.getElementById('btn-close-note').addEventListener('click', function () { noteModal.hidden = true; });
  noteModal.addEventListener('click', function (e) { if (e.target === noteModal) noteModal.hidden = true; });

  publishForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    var text = publishInput.value.trim();
    if (!text) {
      publishError.textContent = 'Please enter a short update before sending.';
      publishError.classList.remove('hidden');
      publishInput.focus();
      return;
    }
    publishError.classList.add('hidden');
    grp.messages.unshift({
      id: StudyFlow.makeId('msg'),
      author: state.user.name || 'Alex M.',
      role: 'You',
      tag: 'Study Update',
      time: 'Just now',
      body: text,
      noteTitle: '',
      rsvpCount: 0,
      isDemo: false
    });
    state.isSampleData = false;
    StudyFlow.saveState(state);
    publishInput.value = '';
    render();
    StudyFlow.showToast('Update posted to local demo feed.');
  });

  function toggleMute() {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    grp.muted = !grp.muted;
    StudyFlow.saveState(state);
    render();
    StudyFlow.showToast(grp.muted ? 'Updates muted.' : 'Updates enabled.');
  }

  document.getElementById('btn-header-mute').addEventListener('click', toggleMute);
  document.getElementById('btn-mute-row').addEventListener('click', toggleMute);

  document.getElementById('btn-report-row').addEventListener('click', function () {
    StudyFlow.showToast('Demo note: In a live deployment, this would flag content for review.');
  });

  var leavePending = false;
  document.getElementById('btn-leave-row').addEventListener('click', function () {
    var grp = StudyFlow.getActiveGroup(state);
    if (!grp) return;
    if (!leavePending) {
      leavePending = true;
      this.querySelector('span').textContent = '↪ Tap again to confirm leave';
      StudyFlow.showToast('Tap "Leave group" again to confirm.');
      return;
    }
    grp.joined = false;
    StudyFlow.saveState(state);
    window.location.href = '../study-groups/index.html';
  });

  render();
});
