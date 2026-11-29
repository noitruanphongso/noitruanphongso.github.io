const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// Kiểm tra tài khoản giáo viên
async function initTeacherDashboard() {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    // Nếu chưa đăng nhập
    if (userError || !user) {
        window.location.href = "index.html";
        return;
    }

    // Lấy thông tin hồ sơ
    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active, must_change_password")
            .eq("id", user.id)
            .single();

    // Kiểm tra hồ sơ
    if (
    profileError ||
    !profile ||
    profile.role !== "teacher" ||
    profile.is_active === false
) {

        alert("Tài khoản không có quyền truy cập Dashboard giáo viên.");

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";

        return;
    }
// BẮT BUỘC ĐỔI MẬT KHẨU NẾU ĐƯỢC ADMIN CẤP LẠI
if (profile.must_change_password === true) {
    changePasswordModal.hidden = false;

    // Không cho phép hủy việc đổi mật khẩu
    document.getElementById("closePasswordModal").style.display = "none";

    changePasswordButton.style.display = "none";
}
    // Hiển thị họ tên giáo viên
    document.getElementById("teacherName").textContent =
        profile.full_name || "Giáo viên";

}


// Xử lý đăng xuất
document.getElementById("logoutButton").addEventListener("click", async function () {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Đăng xuất không thành công: " + error.message);
        return;
    }

    window.location.href = "index.html";

});


// MỞ CỬA SỔ ĐỔI MẬT KHẨU
const changePasswordButton = document.getElementById("changePasswordButton");
const changePasswordModal = document.getElementById("changePasswordModal");

changePasswordButton.addEventListener("click", function () {
    changePasswordModal.hidden = false;
});

// ĐÓNG CỬA SỔ
document.getElementById("closePasswordModal").addEventListener("click", function () {
    changePasswordModal.hidden = true;
});

// LƯU MẬT KHẨU MỚI
document.getElementById("saveNewPassword").addEventListener("click", async function () {

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmNewPassword = document.getElementById("confirmNewPassword").value;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
        alert("Vui lòng nhập đầy đủ thông tin.");
        return;
    }

    if (newPassword.length < 8) {
        alert("Mật khẩu mới phải có ít nhất 8 ký tự.");
        return;
    }

    if (newPassword !== confirmNewPassword) {
        alert("Mật khẩu xác nhận không khớp.");
        return;
    }

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
        return;
    }

    // Xác nhận mật khẩu hiện tại
    const { data: loginData, error: loginError } =
        await supabaseClient.auth.signInWithPassword({
            email: user.email,
            password: currentPassword
        });

    if (loginError || loginData.user.id !== user.id) {
        alert("Mật khẩu hiện tại không chính xác.");
        return;
    }

    // Cập nhật mật khẩu mới
    const { error: updateError } =
        await supabaseClient.auth.updateUser({
            password: newPassword
        });

    if (updateError) {
        alert("Không thể đổi mật khẩu: " + updateError.message);
        return;
    }
    // XÁC NHẬN ĐÃ ĐỔI MẬT KHẨU VỚI SUPABASE
const { data: confirmData, error: confirmError } =
    await supabaseClient.functions.invoke("manage-teachers", {
        body: {
            action: "complete_password_change"
        }
    });

if (confirmError || !confirmData?.success) {
    alert(
        "Mật khẩu mới đã được cập nhật, nhưng hệ thống chưa xác nhận hoàn tất.\n\n" +
        "Bạn hãy thử lại. Lúc này, nhập mật khẩu vừa đổi thành công vào ô " +
        "'Mật khẩu hiện tại' và chọn một mật khẩu mới khác.\n\n" +
        (confirmError?.message || confirmData?.error || "")
    );
    return;
}

    alert("Đổi mật khẩu thành công!");

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmNewPassword").value = "";

    changePasswordModal.hidden = true;
});
// Khởi chạy Dashboard
initTeacherDashboard();