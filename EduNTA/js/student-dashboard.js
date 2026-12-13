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
// 7. ĐIỀU HƯỚNG 5 TAB HỌC SINH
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
// 6. KHỞI ĐỘNG TRANG HỌC SINH

initializeStudentDashboard();
// ==========================================
// 8. HIỆU ỨNG TÊN LỬA BAY VÚT NGANG QUA
// ==========================================

function startCosmicRocket() {
    const rocket = document.getElementById("cosmicRocket");
    if (!rocket) return;

    function launchRocket() {
        // Reset trạng thái cũ
        rocket.classList.remove("fly");
        void rocket.offsetWidth; // Ép trình duyệt khởi động lại animation

        // Chọn độ cao xuất phát ngẫu nhiên (từ 15% đến 80% màn hình)
        const startTop = Math.floor(Math.random() * 65) + 15;
        // Chọn độ lệch bay chéo lên hoặc chéo xuống (-220px đến +180px)
        const deltaY = Math.floor(Math.random() * 400) - 220;
        // Tính góc nghiêng mũi tên lửa khớp với quỹ đạo bay
        const angle = Math.atan2(deltaY, window.innerWidth) * (180 / Math.PI);

        rocket.style.top = `${startTop}%`;
        rocket.style.setProperty("--rocket-dy", `${deltaY}px`);
        rocket.style.setProperty("--rocket-angle", `${angle.toFixed(1)}deg`);

        // Kích hoạt bay vút
        rocket.classList.add("fly");

        // Lên lịch cho lần phóng tiếp theo ngẫu nhiên sau 10 đến 18 giây
        const nextDelay = Math.floor(Math.random() * 8000) + 10000;
        setTimeout(launchRocket, nextDelay);
    }

    // Phóng chiếc đầu tiên sau 3 giây kể từ khi vào trang
    setTimeout(launchRocket, 3000);
}

startCosmicRocket();