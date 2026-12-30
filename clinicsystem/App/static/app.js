(function () {
    const config = document.currentScript.dataset;
    const idleLimit = Number(config.idleMs);
    let lastActivity = Date.now();

    function csrfToken() {
        const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    function checkSession() {
        if (Date.now() - lastActivity >= idleLimit) {
            window.location.href = config.logoutUrl;
            return;
        }

        fetch(config.heartbeatUrl, {
            method: 'POST',
            headers: { 'X-CSRFToken': csrfToken() },
            credentials: 'same-origin'
        })
            .then(response => {
                if (response.status === 401) window.location.href = config.loginUrl;
            })
            .catch(error => console.error('Session check failed:', error));
    }

    function refreshIndicators() {
        const dots = document.querySelectorAll('[data-indicator]');
        if (!dots.length) return;

        fetch(config.indicatorsUrl, { cache: 'no-store', credentials: 'same-origin' })
            .then(response => response.ok ? response.json() : null)
            .then(data => {
                if (!data) return;
                dots.forEach(dot => { dot.hidden = !data[dot.dataset.indicator]; });
            })
            .catch(error => console.error('Indicator check failed:', error));
    }

    document.querySelectorAll('.toast:not(#ajaxToast):not(#formToast)').forEach(element => {
        new bootstrap.Toast(element, { delay: 3000 }).show();
    });

    document.querySelectorAll('form[data-loading]').forEach(form => {
        form.addEventListener('submit', () => {
            const button = form.querySelector('[type="submit"]');
            const spinner = button.querySelector('.spinner-border');
            button.disabled = true;
            button.firstElementChild.textContent = form.dataset.loading;
            if (spinner) spinner.classList.remove('d-none');
        });
    });

    ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'].forEach(name => {
        document.addEventListener(name, () => { lastActivity = Date.now(); }, { passive: true });
    });

    setInterval(checkSession, Number(config.heartbeatMs));
    setInterval(refreshIndicators, 20000);

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            checkSession();
            refreshIndicators();
        }
    });

    window.addEventListener('pageshow', checkSession);
})();
