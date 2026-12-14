
/* ==========================================
   DGON-POS - SPLASH SCREEN V8
   Design by Thang Quang
========================================== */

(function () {
    "use strict";

    const SPLASH_DURATION = 2500;
    const FADE_DURATION = 650;
    const BACKGROUND_DURATION = 3000;

    let splashTimer = null;
    let fadeTimer = null;
    let hiddenAt = 0;

    function showDgonSplash() {

        if (!document.body || document.hidden) {
            return;
        }

        clearTimeout(splashTimer);
        clearTimeout(fadeTimer);

        const oldSplash = document.getElementById("dgonSplash");

        if (oldSplash) {
            oldSplash.remove();
        }

        document.body.classList.add("dgon-loading");

        const splash = document.createElement("div");

        splash.id = "dgonSplash";

        splash.setAttribute("role", "status");
        splash.setAttribute(
            "aria-label",
            "Chào mừng đến với DGON"
        );

        splash.innerHTML = `
            <div class="dgon-splash-circle dgon-circle-1"></div>
            <div class="dgon-splash-circle dgon-circle-2"></div>
            <div class="dgon-splash-circle dgon-circle-3"></div>
            <div class="dgon-splash-circle dgon-circle-4"></div>

            <div class="dgon-splash-content">

                <div class="dgon-welcome">
                    WELCOME TO
                </div>

                <div class="dgon-splash-logo-box">

                    <span class="dgon-sparkle dgon-sparkle-1">
                        ✦
                    </span>

                    <span class="dgon-sparkle dgon-sparkle-2">
                        ✧
                    </span>

                    <img
                        src="./anh2.png"
                        alt="DGON Logo"
                        class="dgon-splash-logo"
                        loading="eager"
                    >

                    <div
                        class="dgon-splash-logo-fallback"
                        hidden
                    >
                        D
                    </div>

                </div>

                <h1 class="dgon-splash-title">
                    DGON
                </h1>

                <p class="dgon-splash-subtitle">
                    COFFEE &amp; FRUIT
                </p>

                <div class="dgon-splash-line"></div>

                <p class="dgon-splash-slogan">
                    Fresh &amp; Sweet.
                </p>

                <p class="dgon-splash-description">
                    Hương vị tươi mới mỗi ngày
                </p>

                <div class="dgon-splash-loading">

                    <div class="dgon-progress-track">

                        <div class="dgon-progress-bar"></div>

                    </div>

                    <p class="dgon-loading-text">
                        Đang khởi động ứng dụng...
                    </p>

                </div>

            </div>

            <div class="dgon-splash-footer">

                <p>Design by Thăng Quang</p>

                <small>DGON POINT OF SALE</small>

            </div>
        `;

        document.body.prepend(splash);

        const logo = splash.querySelector(
            ".dgon-splash-logo"
        );

        const fallback = splash.querySelector(
            ".dgon-splash-logo-fallback"
        );

        function showFallback() {

            logo.hidden = true;
            fallback.hidden = false;

        }

        logo.addEventListener("error", showFallback);

        if (logo.complete && logo.naturalWidth === 0) {
            showFallback();
        }

        splashTimer = setTimeout(function () {

            hideDgonSplash();

        }, SPLASH_DURATION);

    }

    function hideDgonSplash() {

        const splash = document.getElementById(
            "dgonSplash"
        );

        if (!splash) {

            document.body.classList.remove(
                "dgon-loading"
            );

            return;

        }

        splash.classList.add("dgon-splash-hide");

        fadeTimer = setTimeout(function () {

            splash.remove();

            document.body.classList.remove(
                "dgon-loading"
            );

        }, FADE_DURATION);

    }

    // ==========================================
    // KHOI DONG LAN DAU
    // ==========================================

    if (document.body) {

        showDgonSplash();

    } else {

        document.addEventListener(
            "DOMContentLoaded",
            showDgonSplash,
            { once: true }
        );

    }

    // ==========================================
    // MO LAI APP TU CHE DO CHAY NEN
    // ==========================================

    document.addEventListener(
        "visibilitychange",
        function () {

            if (document.hidden) {

                hiddenAt = Date.now();

                return;

            }

            const backgroundTime =
                Date.now() - hiddenAt;

            if (
                hiddenAt > 0 &&
                backgroundTime >= BACKGROUND_DURATION
            ) {

                showDgonSplash();

            }

            hiddenAt = 0;

        }
    );

    // ==========================================
    // KHOI PHUC TRANG TU BO NHO TRINH DUYET
    // ==========================================

    window.addEventListener(
        "pageshow",
        function (event) {

            if (event.persisted) {

                hiddenAt = 0;

                showDgonSplash();

            }

        }
    );

    // Ho tro kiem tra thu cong

    window.showDgonSplash = showDgonSplash;

})();
