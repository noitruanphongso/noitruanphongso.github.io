alert("manage-students.js đã được tải!");
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Danh sách dữ liệu học sinh và lớp
let allStudents = [];
let allClasses = [];

// Kiểm tra quyền quản trị viên
async function initManageStudents() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    console.log("Kiểm tra người dùng:", userData.user);
console.log("Lỗi người dùng:", userError);

if (userError || !userData.user) {
    alert("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
    window.location.href = "index.html";
    return;
}

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active")
            .eq("id", userData.user.id)
            .single();

    console.log("Thông tin hồ sơ:", profile);
console.log("Lỗi truy vấn hồ sơ:", profileError);

if (
    profileError ||
    !profile ||
    profile.role !== "admin" ||
    profile.is_active === false
) {
    alert(
        "Lỗi kiểm tra quyền Admin:\n" +
        "Role: " + (profile?.role || "Không tìm thấy") +
        "\nIs active: " + profile?.is_active +
        "\nLỗi: " + (profileError?.message || "Không có")
    );

    window.location.href = "index.html";
    return;
}

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";
}

// Đăng xuất
document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    }
);

// Khởi chạy
initManageStudents();
