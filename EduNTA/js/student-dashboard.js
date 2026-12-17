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
// Phần tử hiển thị tài liệu học tập
const studentDocumentList = document.getElementById("studentDocumentList");


// 3. ĐĂNG XUẤT

async function logoutStudent() {
    // Xóa cờ phiên đăng nhập để lần đăng nhập tiếp theo Phi hành gia NTA xuất hiện lại
    sessionStorage.removeItem("edunta_nta_astronaut_session");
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
        // Tải thư viện tài liệu đã được công bố
await loadStudentDocuments();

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
// 8. THƯ VIỆN TÀI LIỆU HỌC SINH
// ==========================================

async function loadStudentDocuments() {

    studentDocumentList.textContent = "Đang tải tài liệu...";

    const { data: documents, error } = await supabaseClient
        .from("learning_documents")
        .select("id, title, description, subject, file_name, file_path, file_type, file_size, created_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Lỗi tải tài liệu:", error);
        studentDocumentList.textContent =
            "Không thể tải tài liệu. Vui lòng thử lại.";
        return;
    }

    studentDocumentList.replaceChildren();

    if (!documents || documents.length === 0) {
        studentDocumentList.textContent =
            "Hiện chưa có tài liệu học tập được công bố.";
        return;
    }

    const subjects = {
        math: "Toán học",
        literature: "Ngữ văn",
        english: "Tiếng Anh",
        general: "Tài liệu chung"
    };

    for (const item of documents) {

        const card = document.createElement("div");
        card.className = "information-card";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const description = document.createElement("p");
        description.textContent =
            item.description || "Không có mô tả.";

        const subject = document.createElement("p");
        subject.textContent =
            "Môn học: " + (subjects[item.subject] || item.subject);

        const fileName = document.createElement("p");
        fileName.textContent = "Tệp: " + item.file_name;

        const openButton = document.createElement("button");
        openButton.textContent = "Xem / Tải tài liệu";

        openButton.addEventListener("click", async function () {

            openButton.disabled = true;
            openButton.textContent = "Đang chuẩn bị...";

            try {

                const { data, error } = await supabaseClient.storage
                    .from("learning-resources")
                    .createSignedUrl(item.file_path, 300);

                if (error) {
                    throw error;
                }

                window.open(data.signedUrl, "_blank", "noopener");

            } catch (error) {

                console.error("Lỗi mở tài liệu:", error);

                alert("Không thể mở tài liệu: " + error.message);

            } finally {

                openButton.disabled = false;
                openButton.textContent = "Xem / Tải tài liệu";

            }

        });

        card.append(
            title,
            description,
            subject,
            fileName,
            openButton
        );

        studentDocumentList.appendChild(card);
    }
}
// ==========================================
// 7. KHỞI ĐỘNG TRANG HỌC SINH
// ==========================================

initializeStudentDashboard();