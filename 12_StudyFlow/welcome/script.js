document.addEventListener('DOMContentLoaded', function () {
  var sampleBtn = document.getElementById('btn-view-sample');
  if (sampleBtn) {
    sampleBtn.addEventListener('click', function () {
      var state = StudyFlow.resetDemoData();
      state.user.loggedIn = true;
      StudyFlow.saveState(state);
      window.location.href = '../review-plan/index.html';
    });
  }
});
