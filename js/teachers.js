// KẾT NỐI SUPABASE
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// KIỂM TRA QUYỀN QUẢN TRỊ
async function checkAdmin() {

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return false;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role")
            .eq("id", userData.user.id)
            .single();

    if (profileError || !profile || profile.role !== "admin") {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return false;
    }

    document.querySelector(".admin-user span").textContent =
        profile.full_name || "Quản trị viên";

    return true;
}


// TẢI DANH SÁCH GIÁO VIÊN
async function loadTeachers() {

    const teacherList = document.getElementById("teacherList");

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, full_name, email, created_at")
        .eq("role", "teacher")
        .order("created_at", { ascending: false });

    if (error) {
        teacherList.textContent = "";

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "Không thể tải danh sách giáo viên.";

        row.appendChild(cell);
        teacherList.appendChild(row);

        console.error("Lỗi tải giáo viên:", error.message);
        return;
    }

    teacherList.textContent = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "Chưa có tài khoản giáo viên.";

        row.appendChild(cell);
        teacherList.appendChild(row);
        return;
    }

    data.forEach((teacher, index) => {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            teacher.full_name || "Chưa cập nhật",
            teacher.email,
            teacher.created_at
                ? new Date(teacher.created_at).toLocaleDateString("vi-VN")
                : "—",
            "Chưa kiểm tra",
            "—"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        teacherList.appendChild(row);

    });

}


// ĐĂNG XUẤT
document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Không thể đăng xuất. Vui lòng thử lại.");
            return;
        }

        window.location.href = "index.html";

    });


// KHỞI ĐỘNG TRANG
async function initTeachers() {

    const isAdmin = await checkAdmin();

    if (!isAdmin) return;

    await loadTeachers();

}

initTeachers();

// QUẢN LÝ CỬA SỔ THÊM GIÁO VIÊN
const teacherModal = document.getElementById("teacherModal");
const teacherForm = document.getElementById("teacherForm");
const teacherFormMessage = document.getElementById("teacherFormMessage");

const addTeacherButton = document.getElementById("addTeacherButton");
const closeTeacherModal = document.getElementById("closeTeacherModal");
const cancelTeacherModal = document.getElementById("cancelTeacherModal");
const saveTeacherButton = document.getElementById("saveTeacherButton");


// MỞ BIỂU MẪU
function openTeacherModal() {
    teacherForm.reset();
    teacherFormMessage.textContent = "";
    teacherModal.hidden = false;
    document.getElementById("teacherFullName").focus();
}


// ĐÓNG BIỂU MẪU
function closeTeacherModalWindow() {
    teacherModal.hidden = true;
    teacherForm.reset();
    teacherFormMessage.textContent = "";
}


// GẮN SỰ KIỆN MỞ VÀ ĐÓNG
addTeacherButton.addEventListener("click", openTeacherModal);

closeTeacherModal.addEventListener("click", closeTeacherModalWindow);

cancelTeacherModal.addEventListener("click", closeTeacherModalWindow);


// ĐÓNG KHI NHẤN RA NGOÀI BIỂU MẪU
teacherModal.addEventListener("click", function(event) {
    if (event.target === teacherModal) {
        closeTeacherModalWindow();
    }
});


// GỬI BIỂU MẪU TẠO TÀI KHOẢN
teacherForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const fullName = document.getElementById("teacherFullName").value.trim();
    const email = document.getElementById("teacherEmail").value.trim();
    const password = document.getElementById("teacherPassword").value;

    if (!fullName || !email || !password) {
        teacherFormMessage.textContent = "Vui lòng nhập đầy đủ thông tin.";
        return;
    }

    if (password.length < 8) {
        teacherFormMessage.textContent = "Mật khẩu phải có ít nhất 8 ký tự.";
        return;
    }

    saveTeacherButton.disabled = true;
    saveTeacherButton.textContent = "Đang tạo tài khoản...";
    teacherFormMessage.textContent = "Vui lòng chờ trong giây lát.";

    try {

        const { data, error } = await supabaseClient.functions.invoke(
            "manage-teachers",
            {
                body: {
                    action: "create",
                    full_name: fullName,
                    email: email,
                    password: password
                }
            }
        );

        if (error) {
            console.error("Lỗi tạo giáo viên:", error);

            let message = "Không thể tạo tài khoản.";

            if (error.context) {
                try {
                    const details = await error.context.json();
                    message = details.error || message;
                } catch (_) {}
            }

            teacherFormMessage.textContent = message;
            return;
        }

        if (!data || !data.success) {
            teacherFormMessage.textContent =
                data?.error || "Tạo tài khoản thất bại.";
            return;
        }

        alert("Đã tạo tài khoản giáo viên thành công!");

        closeTeacherModalWindow();

        await loadTeachers();

    } catch (error) {

        console.error("Lỗi hệ thống:", error);

        teacherFormMessage.textContent =
            "Đã xảy ra lỗi. Vui lòng thử lại.";

    } finally {

        saveTeacherButton.disabled = false;
        saveTeacherButton.textContent = "Tạo tài khoản";

    }

});