// =========================================================
// contact-form.js: sends the "Send a message" form without
// leaving the page, then shows the thank-you message.
// =========================================================
(function () {
    'use strict';

    const form = document.getElementById('cfForm');
    if (!form) return;

    const done = document.getElementById('cfDone');
    const again = document.getElementById('cfAgain');
    const error = document.getElementById('cfError');
    const send = document.getElementById('cfSend');
    const label = send.querySelector('.cf-send-label');

    function showError(text) {
        error.textContent = text;
        error.hidden = false;
    }

    // Check the fields in the browser first
    function valid() {
        let ok = true;
        form.querySelectorAll('.cf-input').forEach(function (input) {
            const bad = !input.checkValidity();
            input.classList.toggle('is-invalid', bad);
            if (bad) ok = false;
        });
        if (!ok) {
            showError('Please fill in your name, a valid email and a message (at least 10 characters).');
            const first = form.querySelector('.cf-input.is-invalid');
            if (first) first.focus();
        }
        return ok;
    }

    form.querySelectorAll('.cf-input').forEach(function (input) {
        input.addEventListener('input', function () {
            if (input.checkValidity()) input.classList.remove('is-invalid');
        });
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        error.hidden = true;
        if (!valid()) return;

        send.disabled = true;
        label.textContent = 'Sending…';

        try {
            const res = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { 'Accept': 'application/json' }
            });
            const data = await res.json().catch(function () { return {}; });
            if (res.ok && data.ok) {
                form.hidden = true;
                done.hidden = false;
                done.focus();
                form.reset();
            } else {
                showError(data.error || 'Sorry, the message could not be sent. Please email me at anindomahmood1@gmail.com.');
            }
        } catch (err) {
            showError('No connection. Please check your internet and try again.');
        } finally {
            send.disabled = false;
            label.textContent = 'Send message';
        }
    });

    again.addEventListener('click', function () {
        done.hidden = true;
        form.hidden = false;
        form.querySelector('input[name="Name"]').focus();
    });
})();
