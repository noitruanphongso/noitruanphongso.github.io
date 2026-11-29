const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Kiểm tra quyền quản trị viên
async function initNotifications() {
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

    await loadNotifications();
}

// Gửi thông báo đến tất cả giáo viên
async function sendNotification(event) {
    event.preventDefault();

    const title = document
        .getElementById("notificationTitle")
        .value.trim();

    const message = document
        .getElementById("notificationContent")
        .value.trim();

    const messageBox = document.getElementById(
        "notificationFormMessage"
    );

    if (!title || !message) {
        messageBox.textContent =
            "Vui lòng nhập đầy đủ tiêu đề và nội dung.";
        return;
    }

    const sendButton = document.getElementById(
        "sendNotificationButton"
    );

    sendButton.disabled = true;
    sendButton.textContent = "Đang gửi...";

    // recipient_id = null: thông báo chung cho tất cả giáo viên
    const { error } = await supabaseClient
        .from("notifications")
        .insert({
            recipient_id: null,
            title: title,
            message: message
        });

    sendButton.disabled = false;
    sendButton.textContent = "Gửi thông báo";

    if (error) {
        messageBox.textContent =
            "Không thể gửi thông báo: " + error.message;
        console.error(error);
        return;
    }

    messageBox.textContent = "Đã gửi thông báo thành công!";

    document.getElementById("notificationForm").reset();

    await loadNotifications();
}

// Tải danh sách thông báo
async function loadNotifications() {
    const notificationList = document.getElementById(
        "notificationList"
    );

    notificationList.innerHTML =
        '<tr><td colspan="4">Đang tải dữ liệu...</td></tr>';

    const { data: notifications, error } = await supabaseClient
        .from("notifications")
        .select("id, title, message, created_at, recipient_id")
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

// Sự kiện gửi thông báo
document.getElementById("notificationForm")
    .addEventListener("submit", sendNotification);

// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

// Khởi chạy
initNotifications();