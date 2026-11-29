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
        .select("id, full_name, email, created_at, is_active")
        .eq("role", "teacher")
        .order("created_at", { ascending: false });

    teacherList.textContent = "";

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "Không thể tải danh sách giáo viên.";

        row.appendChild(cell);
        teacherList.appendChild(row);

        console.error("Lỗi tải giáo viên:", error.message);
        return;
    }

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
        const isActive = teacher.is_active !== false;

        const values = [
            index + 1,
            teacher.full_name || "Chưa cập nhật",
            teacher.email || "",
            teacher.created_at
                ? new Date(teacher.created_at).toLocaleDateString("vi-VN")
                : "—",
            isActive ? "Đang hoạt động" : "Đã khóa"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

const editButton = document.createElement("button");
editButton.textContent = "Sửa";
editButton.dataset.action = "edit";
editButton.dataset.id = teacher.id;

const statusButton = document.createElement("button");
statusButton.textContent = isActive ? "Khóa" : "Mở khóa";
statusButton.dataset.action = "toggle";
statusButton.dataset.id = teacher.id;
statusButton.dataset.active = String(isActive);

const resetPasswordButton = document.createElement("button");
resetPasswordButton.textContent = "Cấp lại mật khẩu";
resetPasswordButton.dataset.action = "reset-password";
resetPasswordButton.dataset.id = teacher.id;

actionCell.append(editButton, statusButton, resetPasswordButton);

        row.appendChild(actionCell);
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

// XỬ LÝ NÚT SỬA VÀ KHÓA/MỞ KHÓA GIÁO VIÊN

const editTeacherModal = document.getElementById("editTeacherModal");
const editTeacherForm = document.getElementById("editTeacherForm");
const editTeacherFullName = document.getElementById("editTeacherFullName");
const editTeacherEmail = document.getElementById("editTeacherEmail");
const editTeacherFormMessage = document.getElementById("editTeacherFormMessage");
const saveEditTeacherButton = document.getElementById("saveEditTeacherButton");

let editingTeacherId = null;


// ĐÓNG CỬA SỔ CHỈNH SỬA

function closeEditTeacherWindow() {
    editTeacherModal.hidden = true;
    editTeacherForm.reset();
    editTeacherFormMessage.textContent = "";
    editingTeacherId = null;
}


// NÚT ĐÓNG VÀ HỦY

document.getElementById("closeEditTeacherModal")
    .addEventListener("click", closeEditTeacherWindow);

document.getElementById("cancelEditTeacherModal")
    .addEventListener("click", closeEditTeacherWindow);


// XỬ LÝ NÚT SỬA VÀ KHÓA/MỞ KHÓA

document.getElementById("teacherList").addEventListener("click", async function(event) {

    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const teacherId = button.dataset.id;
    const action = button.dataset.action;

    // CHỈNH SỬA GIÁO VIÊN

    if (action === "edit") {

        const row = button.closest("tr");

        editingTeacherId = teacherId;

        editTeacherFullName.value = row.children[1].textContent;
        editTeacherEmail.value = row.children[2].textContent;

        editTeacherFormMessage.textContent = "";

        editTeacherModal.hidden = false;

        return;
    }

// CẤP LẠI MẬT KHẨU GIÁO VIÊN

if (action === "reset-password") {

    if (!confirm(
        "Bạn có chắc muốn cấp lại mật khẩu? Mật khẩu hiện tại sẽ không còn sử dụng được."
    )) return;

    const { data, error } = await supabaseClient.functions.invoke(
        "manage-teachers",
        {
            body: {
                action: "reset_password",
                teacherId: teacherId
            }
        }
    );

    if (error || !data?.success) {
        alert(data?.error || "Không thể cấp lại mật khẩu.");
        return;
    }

    alert(
        "MẬT KHẨU TẠM THỜI:\n\n" +
        data.temporaryPassword +
        "\n\nHãy lưu lại và gửi riêng cho giáo viên."
    );

    return;
}
    // KHÓA / MỞ KHÓA GIÁO VIÊN

    if (action === "toggle") {

        const isActive = button.dataset.active === "true";

        const message = isActive
            ? "Bạn có chắc muốn khóa tài khoản này?"
            : "Bạn có chắc muốn mở khóa tài khoản này?";

        if (!confirm(message)) return;

        const { data, error } = await supabaseClient.functions.invoke(
            "manage-teachers",
            {
                body: {
                    action: "set_active",
                    teacherId: teacherId,
                    is_active: !isActive
                }
            }
        );

        if (error || !data?.success) {
            alert(data?.error || "Không thể thay đổi trạng thái tài khoản.");
            return;
        }

        alert("Đã cập nhật trạng thái tài khoản.");
        await loadTeachers();
    }

});


// LƯU THÔNG TIN CHỈNH SỬA

editTeacherForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const fullName = editTeacherFullName.value.trim();
    const email = editTeacherEmail.value.trim();

    if (!fullName || !email) {
        editTeacherFormMessage.textContent =
            "Họ tên và email không được để trống.";
        return;
    }

    saveEditTeacherButton.disabled = true;
    saveEditTeacherButton.textContent = "Đang lưu...";

    const { data, error } = await supabaseClient.functions.invoke(
        "manage-teachers",
        {
            body: {
                action: "update",
                teacherId: editingTeacherId,
                full_name: fullName,
                email: email
            }
        }
    );

    saveEditTeacherButton.disabled = false;
    saveEditTeacherButton.textContent = "Lưu thay đổi";

    if (error || !data?.success) {
        editTeacherFormMessage.textContent =
            data?.error || "Không thể cập nhật thông tin giáo viên.";
        return;
    }

    closeEditTeacherWindow();
    await loadTeachers();

});