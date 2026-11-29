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
            .select("full_name, role, is_active")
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


// Khởi chạy Dashboard
initTeacherDashboard();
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

    alert("Đổi mật khẩu thành công!");

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmNewPassword").value = "";

    changePasswordModal.hidden = true;
});