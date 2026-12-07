
/* =====================================
   CHRISTMAS EFFECT - NTANPHONGSO
   ===================================== */

(() => {
    const snowContainer = document.getElementById("christmasSnow");

    if (!snowContainer) return;

    // Tự động giảm số lượng tuyết trên điện thoại
    const isMobile = window.matchMedia("(max-width: 600px)").matches;
    const snowCount = isMobile ? 22 : 45;

    for (let i = 0; i < snowCount; i++) {
        const snow = document.createElement("span");

        snow.className = "snowflake";
        snow.textContent = Math.random() > 0.5 ? "❄" : "•";

        snow.style.left = Math.random() * 100 + "%";
        snow.style.fontSize = (Math.random() * 10 + 8) + "px";
        snow.style.animationDuration = (Math.random() * 10 + 8) + "s";
        snow.style.animationDelay = (Math.random() * 12) + "s";

        snowContainer.appendChild(snow);
    }
})();
