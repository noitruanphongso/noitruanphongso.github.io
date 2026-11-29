const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// Kiểm tra đăng nhập và quyền giáo viên
async function initNotifications() {

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    const user = userData.user;

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active, must_change_password")
            .eq("id", user.id)
            .single();

    if (
        profileError ||
        !profile ||
        profile.role !== "teacher" ||
        profile.is_active === false
    ) {
        alert("Bạn không có quyền truy cập trang này.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    // Chưa đổi mật khẩu thì quay về Dashboard
if (profile.must_change_password === true) {
    window.location.href = "teacher-dashboard.html";
    return;
}
    document.getElementById("teacherName").textContent =
        profile.full_name || "Giáo viên";

    await loadNotifications(user.id);
}


// Tải thông báo dành cho giáo viên
async function loadNotifications(userId) {

    const notificationList = document.getElementById(
        "notificationList"
    );

    notificationList.innerHTML =
        '<tr><td colspan="4">Đang tải thông báo...</td></tr>';

    const { data: notifications, error } = await supabaseClient
        .from("notifications")
        .select("id, title, message, created_at, recipient_id")
        .or(`recipient_id.is.null,recipient_id.eq.${userId}`)
        .order("created_at", { ascending: false });

    if (error) {
        notificationList.innerHTML =
            '<tr><td colspan="4">Không tải được thông báo.</td></tr>';
        console.error(error);
        return;
    }

    if (!notifications || notifications.length === 0) {
        notificationList.innerHTML =
            '<tr><td colspan="4">Chưa có thông báo nào.</td></tr>';
        return;
    }

    notificationList.replaceChildren();

    notifications.forEach((notification, index) => {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            notification.title,
            notification.message,
            notification.created_at
                ? new Date(notification.created_at)
                    .toLocaleString("vi-VN")
                : "—"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        notificationList.appendChild(row);
    });
}


// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async () => {

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";

    });


// Khởi chạy
initNotifications();