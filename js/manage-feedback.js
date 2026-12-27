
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

                <td>
    <button type="button"
        class="view-feedback-button"
        data-id="${escapeHTML(item.id)}">
        Xem
    </button>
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


// ==========================================
// XEM PHẢN HỒI VÀ TỰ ĐỘNG ĐÁNH DẤU ĐÃ ĐỌC
// ==========================================

document.getElementById("feedbackTableBody")
    .addEventListener("click", async function (event) {

        const button = event.target.closest(".view-feedback-button");

        if (!button) return;

        const feedbackId = button.dataset.id;

        button.disabled = true;
        button.textContent = "Đang mở...";

        try {
            const { data: feedback, error } = await supabaseClient
                .from("contact_feedback")
                .select("*")
                .eq("id", feedbackId)
                .single();

            if (error) throw error;

            // Nếu chưa đọc thì tự động chuyển thành đã đọc
            if (feedback.status === "unread") {
                const { error: updateError } = await supabaseClient
                    .from("contact_feedback")
                    .update({ status: "read" })
                    .eq("id", feedbackId);

                if (updateError) throw updateError;

                feedback.status = "read";
            }

            // Hiển thị nội dung phản hồi
            document.getElementById("modalFeedbackName").textContent =
                feedback.full_name;

            document.getElementById("modalFeedbackEmail").textContent =
                feedback.email;

            document.getElementById("modalFeedbackDate").textContent =
                formatDate(feedback.created_at);

            document.getElementById("modalFeedbackMessage").textContent =
                feedback.message;

            document.getElementById("feedbackModal").hidden = false;

            // Cập nhật lại danh sách và thống kê
            await loadFeedback();

        } catch (error) {
            console.error("Lỗi mở phản hồi:", error);
            alert("Không thể mở phản hồi. Vui lòng thử lại.");
        } finally {
            button.disabled = false;
            button.textContent = "Xem";
        }
    });

// ĐÓNG CỬA SỔ XEM PHẢN HỒI
function closeFeedbackModal() {
    document.getElementById("feedbackModal").hidden = true;
}

document.getElementById("closeFeedbackModal")
    .addEventListener("click", closeFeedbackModal);

document.getElementById("closeFeedbackButton")
    .addEventListener("click", closeFeedbackModal);
s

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
