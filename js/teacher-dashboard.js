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