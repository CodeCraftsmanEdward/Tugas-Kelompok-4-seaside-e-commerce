(function () {
  'use strict';

  window.onPageReady = function () {
    var existing = Store.getSession();
    if (existing) {
      window.location.replace(existing.role === 'admin' ? 'admin-dasbor.html' : 'index.html');
      return;
    }

    var form = document.getElementById('register-form');
    var errBox = document.getElementById('register-error');
    var fullNameInput = document.getElementById('reg-fullname');

    fullNameInput.addEventListener('input', function () {
      var pos = fullNameInput.selectionStart;
      fullNameInput.value = fullNameInput.value.toUpperCase();
      if (typeof pos === 'number') {
        fullNameInput.setSelectionRange(pos, pos);
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBox.classList.add('hidden');
      try {
        Store.Auth.register({
          fullName: fullNameInput.value,
          username: document.getElementById('reg-username').value,
          nik: document.getElementById('reg-nik').value,
          phone: document.getElementById('reg-phone').value,
          email: document.getElementById('reg-email').value,
          password: document.getElementById('reg-password').value,
          address: {
            province: document.getElementById('reg-province').value,
            city: document.getElementById('reg-city').value,
            district: document.getElementById('reg-district').value,
            postalCode: document.getElementById('reg-postal').value,
            fullAddress: document.getElementById('reg-address').value
          }
        });
        U.toast('Registrasi berhasil. Selamat datang di SeaSide.', 'ok');
        window.location.href = 'index.html';
      } catch (err) {
        errBox.innerHTML = U.icon('alert', 16) + '<span>' + U.esc(err.message) + '</span>';
        errBox.classList.remove('hidden');
        errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };
})();
