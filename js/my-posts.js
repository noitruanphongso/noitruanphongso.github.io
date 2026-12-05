const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// Kiểm tra đăng nhập và quyền giáo viên
async function initMyPosts() {

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "index.html";
        return;
    }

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

    await loadMyPosts(user.id);
}


// Chuyển trạng thái sang tiếng Việt
function getStatusLabel(status) {

    const statuses = {
        draft: "Bản nháp",
        pending: "Chờ duyệt",
        approved: "Đã duyệt",
        rejected: "Bị từ chối",
        revision: "Cần chỉnh sửa"
    };

    return statuses[status] || status;
}


// Tải danh sách bài viết
async function loadMyPosts(userId) {

    const postList = document.getElementById("myPostList");

    const { data: posts, error } = await supabaseClient
        .from("posts")
        .select("*")
        .eq("author_id", userId)
        .order("created_at", { ascending: false });

    if (error) {

        postList.innerHTML = `
            <tr>
                <td colspan="6">Không tải được danh sách bài viết.</td>
            </tr>
        `;

        return;
    }

    if (!posts || posts.length === 0) {

        postList.innerHTML = `
            <tr>
                <td colspan="6">Bạn chưa có bài viết nào.</td>
            </tr>
        `;

        return;
    }


    // Lấy danh sách chuyên mục
    const { data: categories } = await supabaseClient
        .from("categories")
        .select("id, name");

    const categoryMap = {};

    (categories || []).forEach(category => {
        categoryMap[category.id] = category.name;
    });


    // Hiển thị bài viết
    postList.innerHTML = "";

    posts.forEach((post, index) => {

        const row = document.createElement("tr");

        const date = post.created_at
            ? new Date(post.created_at).toLocaleDateString("vi-VN")
            : "—";

        const categoryName =
            categoryMap[post.category_id] || "Chưa phân loại";


        // Cột STT
        const numberCell = document.createElement("td");
        numberCell.textContent = index + 1;


        // Cột tiêu đề
        const titleCell = document.createElement("td");
        titleCell.textContent = post.title;


        // Cột chuyên mục
        const categoryCell = document.createElement("td");
        categoryCell.textContent = categoryName;


        // Cột ngày tạo
        const dateCell = document.createElement("td");
        dateCell.textContent = date;


        // Cột trạng thái
        const statusCell = document.createElement("td");
        statusCell.textContent = getStatusLabel(post.status);


        // Cột thao tác
const actionCell = document.createElement("td");

if (post.status === "draft" || post.status === "revision") {

    const editButton = document.createElement("a");

    editButton.textContent = "Chỉnh sửa";

    editButton.href =
        "edit-post.html?id=" + encodeURIComponent(post.id);

    editButton.className = "edit-post-button";

    actionCell.appendChild(editButton);

} else if (post.status === "approved") {

    const viewButton = document.createElement("a");

    viewButton.textContent = "Xem";

    viewButton.href =
    "post.html?id=" + encodeURIComponent(post.id) + "&from=teacher";

    viewButton.className = "edit-post-button";

    actionCell.appendChild(viewButton);

} else {

    actionCell.textContent = "—";

}


        row.appendChild(numberCell);
        row.appendChild(titleCell);
        row.appendChild(categoryCell);
        row.appendChild(dateCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        postList.appendChild(row);

    });

}


// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Đăng xuất không thành công: " + error.message);
            return;
        }

        window.location.href = "index.html";

    });


// Khởi chạy
initMyPosts();