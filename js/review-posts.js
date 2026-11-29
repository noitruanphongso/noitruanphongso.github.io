const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentAdmin = null;


// Hiển thị thông báo
function showMessage(message, isError = false) {
    alert(message);
}


// Kiểm tra quyền quản trị viên
async function initReviewPosts() {

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    currentAdmin = userData.user;

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role")
            .eq("id", currentAdmin.id)
            .single();

    if (profileError || !profile || profile.role !== "admin") {

        alert("Bạn không có quyền truy cập trang này.");

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    await loadReviewPosts();
}


// Tải danh sách bài viết chờ duyệt
async function loadReviewPosts() {

    const postList = document.getElementById("reviewPostList");

    postList.innerHTML = `
        <tr>
            <td colspan="7">Đang tải dữ liệu...</td>
        </tr>
    `;

    const { data: posts, error } = await supabaseClient
        .from("posts")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

    if (error) {

        postList.innerHTML = `
            <tr>
                <td colspan="7">Không tải được bài viết.</td>
            </tr>
        `;

        console.error(error);
        return;
    }

    if (!posts || posts.length === 0) {

        postList.innerHTML = `
            <tr>
                <td colspan="7">Hiện không có bài viết chờ duyệt.</td>
            </tr>
        `;

        return;
    }


    // Lấy danh sách giáo viên
    const { data: teachers } = await supabaseClient
        .from("profiles")
        .select("id, full_name");

    const teacherMap = {};

    (teachers || []).forEach(teacher => {
        teacherMap[teacher.id] = teacher.full_name;
    });


    // Lấy danh sách chuyên mục
    const { data: categories } = await supabaseClient
        .from("categories")
        .select("id, name");

    const categoryMap = {};

    (categories || []).forEach(category => {
        categoryMap[category.id] = category.name;
    });


    // Hiển thị danh sách
    postList.innerHTML = "";

    posts.forEach((post, index) => {

        const row = document.createElement("tr");

        const numberCell = document.createElement("td");
        numberCell.textContent = index + 1;

        const titleCell = document.createElement("td");
        titleCell.textContent = post.title;

        const authorCell = document.createElement("td");
        authorCell.textContent =
            teacherMap[post.author_id] || "Không xác định";

        const categoryCell = document.createElement("td");
        categoryCell.textContent =
            categoryMap[post.category_id] || "Chưa phân loại";

        const dateCell = document.createElement("td");
        dateCell.textContent = post.created_at
            ? new Date(post.created_at).toLocaleDateString("vi-VN")
            : "—";

        const statusCell = document.createElement("td");
        statusCell.textContent = "Chờ duyệt";

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.textContent = "Xem bài viết";

        viewButton.addEventListener("click", () => {
            viewPost(post);
        });

        actionCell.appendChild(viewButton);

        row.append(
            numberCell,
            titleCell,
            authorCell,
            categoryCell,
            dateCell,
            statusCell,
            actionCell
        );

        postList.appendChild(row);

    });

}


// Xem nội dung bài viết
function viewPost(post) {

    const oldModal = document.getElementById("reviewPostModal");

    if (oldModal) {
        oldModal.remove();
    }

    const modal = document.createElement("div");

    modal.id = "reviewPostModal";

    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.6);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
        z-index: 9999;
    `;

    const content = document.createElement("div");

    content.style.cssText = `
        background: white;
        padding: 25px;
        border-radius: 10px;
        width: 100%;
        max-width: 750px;
        max-height: 85vh;
        overflow-y: auto;
    `;

    const title = document.createElement("h2");
    title.textContent = post.title;

    const summaryTitle = document.createElement("h3");
    summaryTitle.textContent = "Tóm tắt";

    const summary = document.createElement("p");
    summary.textContent = post.summary || "Chưa có tóm tắt.";

    const contentTitle = document.createElement("h3");
    contentTitle.textContent = "Nội dung bài viết";

    const body = document.createElement("div");

    body.textContent = post.content || "Chưa có nội dung.";

    body.style.cssText = `
        white-space: pre-wrap;
        line-height: 1.7;
        overflow-wrap: anywhere;
    `;

    const actions = document.createElement("div");

    actions.style.cssText = `
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 25px;
    `;

    const approveButton = document.createElement("button");
    approveButton.textContent = "Duyệt bài";

    approveButton.addEventListener("click", () => {
        updatePostStatus(post.id, "approved");
    });

    const rejectButton = document.createElement("button");
    rejectButton.textContent = "Từ chối";

    rejectButton.addEventListener("click", () => {
        updatePostStatus(post.id, "rejected");
    });

    const revisionButton = document.createElement("button");
    revisionButton.textContent = "Yêu cầu chỉnh sửa";

    revisionButton.addEventListener("click", () => {
        updatePostStatus(post.id, "revision");
    });

    const closeButton = document.createElement("button");
    closeButton.textContent = "Đóng";

    closeButton.addEventListener("click", () => {
        modal.remove();
    });

    actions.append(
        approveButton,
        rejectButton,
        revisionButton,
        closeButton
    );

    content.append(
        title,
        summaryTitle,
        summary,
        contentTitle,
        body,
        actions
    );

    modal.appendChild(content);

    document.body.appendChild(modal);
}


// Cập nhật trạng thái bài viết
async function updatePostStatus(postId, newStatus) {

    const statusNames = {
        approved: "duyệt",
        rejected: "từ chối",
        revision: "yêu cầu chỉnh sửa"
    };

    const confirmed = confirm(
        "Bạn có chắc chắn muốn " +
        statusNames[newStatus] +
        " bài viết này?"
    );

    if (!confirmed) {
        return;
    }

    const { error } = await supabaseClient
        .from("posts")
        .update({
            status: newStatus,
            updated_at: new Date().toISOString()
        })
        .eq("id", postId)
        .eq("status", "pending");

    if (error) {

        showMessage(
            "Không thể cập nhật trạng thái: " + error.message,
            true
        );

        return;
    }

    document.getElementById("reviewPostModal")?.remove();

    showMessage("Đã cập nhật trạng thái bài viết thành công.");

    await loadReviewPosts();
}


// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async () => {

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";

    });


// Khởi chạy
initReviewPosts();