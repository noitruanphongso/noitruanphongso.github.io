const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Kiểm tra quyền quản trị viên
async function initActivityLogs() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", userData.user.id)
        .single();

    if (error || !profile || profile.role !== "admin") {
        alert("Bạn không có quyền truy cập trang này.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    await loadActivityLogs();
}

// Tải nhật ký hoạt động
async function loadActivityLogs() {
    const logList = document.getElementById("activityLogList");

    logList.innerHTML =
        '<tr><td colspan="6">Đang tải dữ liệu...</td></tr>';

    const { data: logs, error } = await supabaseClient
        .from("activity_logs")
        .select("id, actor_id, action, entity_type, entity_id, details, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        logList.innerHTML =
            '<tr><td colspan="6">Không tải được nhật ký hoạt động.</td></tr>';
        console.error("Lỗi tải nhật ký:", error);
        return;
    }

    if (!logs || logs.length === 0) {
        logList.innerHTML =
            '<tr><td colspan="6">Chưa có hoạt động nào được ghi nhận.</td></tr>';
        return;
    }

    // Lấy thông tin người thực hiện
    const actorIds = [
        ...new Set(logs.map(log => log.actor_id).filter(Boolean))
    ];

    let profileMap = {};

    if (actorIds.length > 0) {
        const { data: profiles, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("id, full_name, email")
                .in("id", actorIds);

        if (!profileError && profiles) {
            profiles.forEach(profile => {
                profileMap[profile.id] =
                    profile.full_name || profile.email || "Không xác định";
            });
        }
    }

    logList.replaceChildren();

    logs.forEach((log, index) => {
        const row = document.createElement("tr");

        const values = [
            index + 1,
            log.actor_id
                ? profileMap[log.actor_id] || "Không xác định"
                : "Hệ thống",
            log.action || "—",
            log.entity_type || "—",
            log.details
                ? JSON.stringify(log.details)
                : "—",
            log.created_at
                ? new Date(log.created_at).toLocaleString("vi-VN")
                : "—"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        logList.appendChild(row);
    });
}

// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

// Khởi chạy
initActivityLogs();