(function () {
  'use strict';

  window.onPageReady = function () {
    var user = Store.getSession();
    if (!user || user.role !== 'admin') return;

    var form = document.getElementById('admin-pwd-form');
    var errBox = document.getElementById('admin-pwd-error');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBox.classList.add('hidden');
      var oldPwd = document.getElementById('old-pwd').value;
      var newPwd = document.getElementById('new-pwd').value;
      var confirmPwd = document.getElementById('confirm-pwd').value;

      try {
        if (newPwd !== confirmPwd) {
          throw new Error('Konfirmasi password baru tidak cocok.');
        }
        Store.Auth.changeAdminFirstPassword(user.id, oldPwd, newPwd);
        U.toast('Password admin diperbarui. Mengalihkan ke dasbor...', 'ok');
        window.location.href = 'admin-dasbor.html';
      } catch (err) {
        errBox.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
        errBox.classList.remove('hidden');
      }
    });
  };
})();
