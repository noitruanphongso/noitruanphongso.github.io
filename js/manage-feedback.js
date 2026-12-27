
// ==========================================
// QUẢN LÝ DỮ LIỆU PHẢN HỒI - NTA
// ==========================================

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ==========================================
// KIỂM TRA QUYỀN QUẢN TRỊ VIÊN
// ==========================================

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

// ==========================================
// HÀM BẢO VỆ NỘI DUNG HIỂN THỊ
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

// ==========================================
// ĐỊNH DẠNG THỜI GIAN
// ==========================================

function formatDate(date) {
    return new Date(date).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// ==========================================
// TẢI DANH SÁCH PHẢN HỒI
// ==========================================

async function loadFeedback() {
    const tableBody = document.getElementById("feedbackTableBody");
    const statusElement = document.getElementById("feedbackStatus");

    tableBody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align:center;">
                Đang tải dữ liệu...
            </td>
        </tr>
    `;

    const { data, error } = await supabaseClient
        .from("contact_feedback")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Lỗi tải phản hồi:", error);
        statusElement.textContent =
            "Không thể tải dữ liệu phản hồi. Vui lòng thử lại.";
        return;
    }

    const feedbackList = data || [];

    // CẬP NHẬT THỐNG KÊ
    document.getElementById("totalFeedback").textContent =
        feedbackList.length;

    document.getElementById("unreadFeedback").textContent =
        feedbackList.filter(item => item.status === "unread").length;

    document.getElementById("readFeedback").textContent =
        feedbackList.filter(item => item.status === "read").length;

    document.getElementById("processedFeedback").textContent =
        feedbackList.filter(item => item.status === "processed").length;

    // HIỂN THỊ BẢNG
    if (feedbackList.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    Chưa có phản hồi nào.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = feedbackList.map(item => {
        const statusLabels = {
            unread: "Chưa đọc",
            read: "Đã đọc",
            processed: "Đã xử lý"
        };

        return `
            <tr>
                <td>${escapeHTML(item.full_name)}</td>

                <td>
                    <a href="mailto:${escapeHTML(item.email)}">
                        ${escapeHTML(item.email)}
                    </a>
                </td>

                <td style="min-width:220px; white-space:pre-wrap;">
                    ${escapeHTML(item.message)}
                </td>

                <td style="min-width:130px;">
                    ${formatDate(item.created_at)}
                </td>

                <td>
                    ${statusLabels[item.status] || "Không xác định"}
                </td>

                <td style="min-width:150px;">
                    <select class="feedback-status-select"
                        data-id="${escapeHTML(item.id)}">
                        <option value="unread"
                            ${item.status === "unread" ? "selected" : ""}>
                            Chưa đọc
                        </option>

                        <option value="read"
                            ${item.status === "read" ? "selected" : ""}>
                            Đã đọc
                        </option>

                        <option value="processed"
                            ${item.status === "processed" ? "selected" : ""}>
                            Đã xử lý
                        </option>
                    </select>
                </td>
            </tr>
        `;
    }).join("");

    statusElement.textContent =
        `Đã tải ${feedbackList.length} phản hồi.`;
}

// ==========================================
// CẬP NHẬT TRẠNG THÁI PHẢN HỒI
// ==========================================

document.getElementById("feedbackTableBody")
    .addEventListener("change", async function (event) {

        if (!event.target.classList.contains("feedback-status-select")) {
            return;
        }

        const feedbackId = event.target.dataset.id;
        const newStatus = event.target.value;

        const { error } = await supabaseClient
            .from("contact_feedback")
            .update({ status: newStatus })
            .eq("id", feedbackId);

        if (error) {
            console.error("Lỗi cập nhật trạng thái:", error);
            alert("Không thể cập nhật trạng thái phản hồi.");
            await loadFeedback();
            return;
        }

        await loadFeedback();
    });

// ==========================================
// ĐĂNG XUẤT
// ==========================================

document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Không thể đăng xuất. Vui lòng thử lại.");
            return;
        }

        window.location.href = "index.html";
    });

// ==========================================
// KHỞI ĐỘNG TRANG
// ==========================================

async function initFeedbackPage() {
    const isAdmin = await checkAdmin();

    if (!isAdmin) return;

    await loadFeedback();
}

initFeedbackPage();
