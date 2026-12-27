/* ==========================================
   NTA LOADING SCREEN CONTROLLER
========================================== */

(function () {
    "use strict";

    const MIN_DISPLAY_TIME = 500;
    const MAX_DISPLAY_TIME = 8000;

    let pageReady = false;
    let minimumTimePassed = false;
    let hidden = false;

    const loader = document.getElementById("ntaLoadingScreen");

    if (!loader) return;

    // Phát hiện kết nối và hiệu năng thiết bị
    const connection = navigator.connection ||
                       navigator.mozConnection ||
                       navigator.webkitConnection;

    const isSlowConnection = connection &&
        (connection.saveData ||
         ["slow-2g", "2g"].includes(connection.effectiveType));

    const isLowPerformance = navigator.hardwareConcurrency &&
                             navigator.hardwareConcurrency <= 2;

    const minimumTime = isSlowConnection ? 850 :
                        isLowPerformance ? 650 :
                        MIN_DISPLAY_TIME;

    // Đóng Loading Screen
    function hideLoader() {
        if (hidden) return;

        hidden = true;

        loader.classList.add("nta-loader-hidden");

        setTimeout(() => {
            loader.remove();
        }, 600);
    }

    function tryHideLoader() {
        if (!pageReady || !minimumTimePassed) return;

        hideLoader();
    }

    // Thời gian hiển thị tối thiểu
    setTimeout(() => {
        minimumTimePassed = true;
        tryHideLoader();
    }, minimumTime);

    // Kiểm tra trang đã tải xong
    function markPageReady() {
        pageReady = true;
        tryHideLoader();
    }

    if (document.readyState === "complete") {
        markPageReady();
    } else {
        window.addEventListener("load", markPageReady, {
            once: true
        });
    }

    // Dự phòng khi tài nguyên tải quá lâu
    setTimeout(() => {
        hideLoader();
    }, MAX_DISPLAY_TIME);

    // Hỗ trợ khi người dùng quay lại trang
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            loader.remove();
        }
    });

})();