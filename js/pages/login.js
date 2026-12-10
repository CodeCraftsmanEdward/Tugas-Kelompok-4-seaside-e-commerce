(function () {
  'use strict';

  window.onPageReady = function () {
    var existing = Store.getSession();
    if (existing) {
      window.location.replace(existing.role === 'admin' ? 'admin-dasbor.html' : 'index.html');
      return;
    }

    var form = document.getElementById('login-form');
    var errBox = document.getElementById('login-error');
    var idInput = document.getElementById('login-identifier');
    var pwdInput = document.getElementById('login-password');
    var reactBox = document.getElementById('reactivate-box');
    var reactUserEl = document.getElementById('reactivate-username');
    var pendingReactUser = null;
    var pendingPassword = '';

    document.querySelectorAll('[data-fill-login]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        idInput.value = btn.getAttribute('data-fill-login');
        pwdInput.value = btn.getAttribute('data-fill-pass');
        errBox.classList.add('hidden');
        idInput.focus();
      });
    });

    function showError(msg) {
      errBox.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(msg) + '</span>';
      errBox.classList.remove('hidden');
    }

    function redirectAfterLogin(user) {
      var next = U.getParam('next');
      if (user.role === 'admin') {
        if (user.mustChangePassword) {
          window.location.href = 'admin-ganti-password.html';
        } else {
          window.location.href = next && next.indexOf('admin-') === 0 ? next : 'admin-dasbor.html';
        }
        return;
      }
      if (next && next.indexOf('admin-') !== 0 && next.indexOf('://') === -1) {
        window.location.href = next;
      } else {
        window.location.href = 'index.html';
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBox.classList.add('hidden');
      reactBox.classList.add('hidden');
      try {
        var res = Store.Auth.login(idInput.value, pwdInput.value);
        if (res.needsReactivation) {
          pendingReactUser = res.user;
          pendingPassword = pwdInput.value;
          reactUserEl.textContent = res.user.username;
          reactBox.classList.remove('hidden');
          return;
        }
        redirectAfterLogin(res.user);
      } catch (err) {
        showError(err.message);
      }
    });

    document.getElementById('reactivate-confirm-btn').addEventListener('click', function () {
      if (!pendingReactUser) return;
      try {
        var user = Store.Auth.reactivate(pendingReactUser.id, pendingPassword);
        U.toast('Akun berhasil diaktifkan kembali.', 'ok');
        redirectAfterLogin(user);
      } catch (err) {
        showError(err.message);
      }
    });

    document.getElementById('reactivate-cancel-btn').addEventListener('click', function () {
      pendingReactUser = null;
      pendingPassword = '';
      reactBox.classList.add('hidden');
    });
  };
})();
