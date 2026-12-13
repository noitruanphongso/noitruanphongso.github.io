// ==========================================
// STUDENT DASHBOARD - EduNTA
// ==========================================

// 1. KẾT NỐI SUPABASE

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. CÁC PHẦN TỬ GIAO DIỆN

const studentName = document.getElementById("studentName");
const welcomeName = document.getElementById("welcomeName");

const logoutButton = document.getElementById("logoutButton");

const passwordModal = document.getElementById("passwordModal");
const passwordForm = document.getElementById("studentPasswordForm");

const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");

const passwordMessage = document.getElementById("passwordMessage");
const changePasswordButton = document.getElementById("changePasswordButton");


// 3. ĐĂNG XUẤT

async function logoutStudent() {
    await supabaseClient.auth.signOut();
    window.location.href = "index.html";
}

logoutButton.addEventListener("click", logoutStudent);


// 4. KIỂM TRA TÀI KHOẢN HỌC SINH

async function initializeStudentDashboard() {

    try {

        const {
            data: { user },
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError || !user) {
            window.location.href = "index.html";
            return;
        }

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("full_name, role, is_active, must_change_password")
                .eq("id", user.id)
                .single();

        if (
            profileError ||
            !profile ||
            profile.role !== "student" ||
            !profile.is_active
        ) {
            await supabaseClient.auth.signOut();
            window.location.href = "index.html";
            return;
        }

        // Chỉ hiển thị trang sau khi xác thực thành công
        document.body.style.visibility = "visible";

        // Hiển thị tên học sinh
        const name = profile.full_name || "Học sinh";

        studentName.textContent = name;
        welcomeName.textContent = name;

        // Kiểm tra yêu cầu đổi mật khẩu
        if (profile.must_change_password) {
            passwordModal.hidden = false;

            // Không cho thao tác ra ngoài modal
            document.body.style.overflow = "hidden";
        }

    } catch (error) {

        console.error("Lỗi khởi tạo trang học sinh:", error);

        window.location.href = "index.html";

    }

}


// ==========================================
// 5. XỬ LÝ ĐỔI MẬT KHẨU
// ==========================================

passwordForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    passwordMessage.textContent = "";
    passwordMessage.style.color = "#C0392B";

    const current = currentPassword.value;
    const newPass = newPassword.value;
    const confirmPass = confirmPassword.value;

    if (!current || !newPass || !confirmPass) {
        passwordMessage.textContent =
            "Vui lòng nhập đầy đủ thông tin.";
        return;
    }

    if (newPass.length < 8) {
        passwordMessage.textContent =
            "Mật khẩu mới phải có ít nhất 8 ký tự.";
        return;
    }

    if (newPass === current) {
        passwordMessage.textContent =
            "Mật khẩu mới phải khác mật khẩu hiện tại.";
        return;
    }

    if (newPass !== confirmPass) {
        passwordMessage.textContent =
            "Mật khẩu xác nhận không khớp.";
        return;
    }

    changePasswordButton.disabled = true;
    changePasswordButton.textContent = "ĐANG XỬ LÝ...";

    try {

        // Gửi yêu cầu đến Edge Function.
        // Việc xác minh và đổi mật khẩu được xử lý phía máy chủ.

        const { data, error } =
            await supabaseClient.functions.invoke(
                "manage-students",
                {
                    body: {
                        action: "complete_password_change",
                        current_password: current,
                        new_password: newPass
                    }
                }
            );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(
                data?.message ||
                "Không thể hoàn tất quá trình đổi mật khẩu."
            );
        }

        // Thông báo thành công.
        passwordMessage.style.color = "#198754";
        passwordMessage.textContent =
            "Đổi mật khẩu thành công!";

        changePasswordButton.textContent = "HOÀN TẤT";

        // Xóa các trường mật khẩu.
        passwordForm.reset();

        setTimeout(() => {
            window.location.reload();
        }, 1200);

    } catch (error) {

        console.error("Lỗi đổi mật khẩu:", error);

        passwordMessage.style.color = "#C0392B";

        passwordMessage.textContent =
            error.message ||
            "Đã xảy ra lỗi. Vui lòng thử lại.";

        changePasswordButton.disabled = false;
        changePasswordButton.textContent =
            "Xác nhận đổi mật khẩu";

    }

});


// ==========================================
// 6. ĐIỀU HƯỚNG 5 TAB HỌC SINH
// ==========================================

const navigationItems = document.querySelectorAll(".student-nav-item");
const tabContents = document.querySelectorAll(".student-tab-content");

navigationItems.forEach(item => {

    item.addEventListener("click", function () {

        const selectedTab = this.dataset.tab;

        // Bỏ trạng thái active ở tất cả nút
        navigationItems.forEach(nav => {
            nav.classList.remove("active");
        });

        // Ẩn tất cả nội dung
        tabContents.forEach(content => {
            content.classList.remove("active");
        });

        // Kích hoạt nút được chọn
        this.classList.add("active");

        // Hiển thị nội dung tương ứng
        const selectedContent = document.querySelector(
            `[data-tab-panel="${selectedTab}"]`
        );

        if (selectedContent) {
            selectedContent.classList.add("active");
        }

    });

});


// ==========================================
// 7. KHỞI ĐỘNG TRANG HỌC SINH
// ==========================================

initializeStudentDashboard();


// ==========================================
// 8. HỆ THỐNG TÊN LỬA, THIÊN THẠCH & VỤ NỔ
// ==========================================

function initCosmicSpace() {
    const stage = document.getElementById("cosmicStage");
    if (!stage) return;

    const meteors = [];
    const METEOR_COUNT = 5;

    function spawnMeteor() {
        const el = document.createElement("div");
        el.className = "cosmic-meteor";

        const size = Math.floor(Math.random() * 28) + 34;
        const x = Math.random() * (window.innerWidth - 180) + 120;
        const y = Math.random() * (window.innerHeight - 220) + 110;

        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.animationDuration = `${Math.floor(Math.random() * 8) + 10}s`;

        stage.appendChild(el);

        const meteorObj = { el, x, y, size, active: true };
        meteors.push(meteorObj);
        return meteorObj;
    }

    for (let i = 0; i < METEOR_COUNT; i++) {
        spawnMeteor();
    }

    function triggerExplosion(x, y) {
        const blast = document.createElement("div");
        blast.className = "cosmic-explosion";
        blast.style.left = `${x}px`;
        blast.style.top = `${y}px`;
        stage.appendChild(blast);

        for (let i = 0; i < 12; i++) {
            const spark = document.createElement("div");
            spark.className = "explosion-spark";
            spark.style.left = `${x}px`;
            spark.style.top = `${y}px`;

            const angle = (Math.PI * 2 * i) / 12;
            const dist = Math.random() * 75 + 45;
            spark.style.setProperty("--sx", `${Math.cos(angle) * dist}px`);
            spark.style.setProperty("--sy", `${Math.sin(angle) * dist}px`);
            stage.appendChild(spark);

            setTimeout(() => spark.remove(), 850);
        }

        const greeting = document.createElement("div");
        greeting.className = "explosion-greeting";
        greeting.textContent = "Hello Nội Trú Anphongsô";
        const safeX = Math.min(Math.max(x, 165), window.innerWidth - 165);
        greeting.style.left = `${safeX}px`;
        greeting.style.top = `${y}px`;
        stage.appendChild(greeting);

        setTimeout(() => blast.remove(), 900);
        setTimeout(() => greeting.remove(), 3300);
    }

    function launchRocket() {
        const rocket = document.createElement("div");
        rocket.className = "cosmic-rocket";
        stage.appendChild(rocket);

        let rx = -140;
        let ry = Math.random() * (window.innerHeight - 200) + 100;

        const activeMeteors = meteors.filter(m => m.active);
        let vy = (Math.random() - 0.5) * 3.5;

        if (activeMeteors.length > 0 && Math.random() < 0.7) {
            const target = activeMeteors[Math.floor(Math.random() * activeMeteors.length)];
            const targetCenterX = target.x + target.size / 2;
            const targetCenterY = target.y + target.size / 2;
            const steps = (targetCenterX - rx) / 9;
            if (steps > 0) {
                vy = (targetCenterY - ry) / steps;
            }
        }

        const vx = 9;
        const angleDeg = Math.atan2(vy, vx) * (180 / Math.PI);

        function animateFlight() {
            rx += vx;
            ry += vy;
            rocket.style.transform = `translate3d(${rx}px, ${ry}px, 0) rotate(${angleDeg}deg)`;

            const noseX = rx + 56;
            const noseY = ry + 9;

            for (let i = 0; i < meteors.length; i++) {
                const m = meteors[i];
                if (!m.active) continue;

                const mx = m.x + m.size / 2;
                const my = m.y + m.size / 2;
                const distance = Math.hypot(noseX - mx, noseY - my);

                if (distance < m.size * 0.65 + 14) {
                    m.active = false;
                    m.el.style.opacity = "0";
                    m.el.style.transform = "scale(0)";
                    rocket.remove();

                    triggerExplosion(mx, my);

                    setTimeout(() => {
                        m.el.remove();
                        const idx = meteors.indexOf(m);
                        if (idx > -1) meteors.splice(idx, 1);
                        spawnMeteor();
                    }, 4000);

                    scheduleNextRocket();
                    return;
                }
            }

            if (rx > window.innerWidth + 180) {
                rocket.remove();
                scheduleNextRocket();
                return;
            }

            requestAnimationFrame(animateFlight);
        }

        requestAnimationFrame(animateFlight);
    }

    function scheduleNextRocket() {
        const delay = Math.floor(Math.random() * 6000) + 7000;
        setTimeout(launchRocket, delay);
    }

    setTimeout(launchRocket, 2500);
}

initCosmicSpace();