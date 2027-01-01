// The sample order on /manufacturers/. Press on the customer's side and the answer shows in the shop's tracker.
// Nothing is sent or saved. Without this script the page shows the order already confirmed.
(function () {
  document.querySelectorAll('.order').forEach(function (box) {
    var tabs = box.querySelectorAll('[data-pick]'), said = box.querySelector('[role="status"]');
    var words = {
      confirm: 'Confirmed. The tracker has the date, and the due date follows.',
      ship: 'Changed. The tracker has the new address, and production has the old one beside it.'
    };
    function show(act, done) {
      box.setAttribute('data-act', act);
      box.setAttribute('data-done', done ? 'yes' : 'no');
      tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === act)); });
      said.textContent = done ? words[act] : '';
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-pick'), false); }); });
    box.querySelectorAll('.press').forEach(function (b) {
      b.addEventListener('click', function () { show(box.getAttribute('data-act'), true); box.querySelector('.again').focus(); });
    });
    box.querySelector('.again').addEventListener('click', function () {
      var act = box.getAttribute('data-act');
      show(act, false);
      box.querySelector('.press.in-' + act).focus();
    });
    box.querySelectorAll('[data-live]').forEach(function (el) { el.hidden = false; });
    show('confirm', false);
  });
})();
