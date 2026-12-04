const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;


// Khởi tạo trang soạn bài
async function initCreatePost() {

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
        alert("Bạn không có quyền soạn bài viết.");
        window.location.href = "index.html";
        return;
    }

        // Chưa đổi mật khẩu thì quay về Dashboard
    if (profile.must_change_password === true) {
        window.location.href = "teacher-dashboard.html";
        return;
    }
    currentUser = user;

    document.getElementById("teacherName").textContent =
        profile.full_name || "Giáo viên";

    await loadCategories();
}


// Tải danh sách chuyên mục
async function loadCategories() {

    const select = document.getElementById("postCategory");

    const { data, error } = await supabaseClient
        .from("categories")
        .select("id, name")
        .order("name");

    if (error) {
        select.innerHTML =
            '<option value="">Không tải được chuyên mục</option>';
        return;
    }

    select.innerHTML =
        '<option value="">-- Chọn chuyên mục --</option>';

    data.forEach(category => {

        const option = document.createElement("option");

        option.value = category.id;
        option.textContent = category.name;

        select.appendChild(option);

    });

}


// Hiển thị thông báo
function showMessage(message, isError = false) {

    const box = document.getElementById("postFormMessage");

    box.textContent = message;

    box.style.color = isError ? "red" : "green";

}


// Lưu bài viết
async function savePost(status) {

    const title = document.getElementById("postTitle").value.trim();
    const categoryId = document.getElementById("postCategory").value;
    const summary = document.getElementById("postSummary").value.trim();
    const content = tinymce.get("postContent")
    ? tinymce.get("postContent").getContent().trim()
    : "";

    const plainText = content
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .trim();

const hasImage = /<img\b/i.test(content);

if (!title || (!plainText && !hasImage)) {
    showMessage("Vui lòng nhập tiêu đề và nội dung bài viết.", true);
    return;
}

    if (!categoryId) {
        showMessage("Vui lòng chọn chuyên mục.", true);
        return;
    }

    // Luôn tạo bài viết ở trạng thái bản nháp
    const postData = {
        title: title,
        summary: summary,
        content: content,
        category_id: categoryId,
        author_id: currentUser.id,
        status: "draft",
        updated_at: new Date().toISOString()
    };

    // Tạo bài viết
    const { data: newPost, error: insertError } =
        await supabaseClient
            .from("posts")
            .insert(postData)
            .select("id")
            .single();

    if (insertError) {
        showMessage("Không thể lưu bài viết: " + insertError.message, true);
        return;
    }

    // Nếu người dùng chọn gửi duyệt
    if (status === "pending") {

        const { error: updateError } = await supabaseClient
            .from("posts")
            .update({
                status: "pending",
                updated_at: new Date().toISOString()
            })
            .eq("id", newPost.id);

        if (updateError) {
            showMessage(
                "Bài viết đã được lưu thành bản nháp nhưng chưa gửi duyệt: " +
                updateError.message,
                true
            );
            return;
        }

        showMessage("Đã gửi bài viết đến quản trị viên!");

    } else {

        showMessage("Đã lưu bản nháp thành công!");

    }

    document.getElementById("postForm").reset();

if (tinymce.get("postContent")) {
    tinymce.get("postContent").setContent("");
}
}


// Nút lưu bản nháp
document.getElementById("saveDraftButton")
    .addEventListener("click", function () {
        savePost("draft");
    });


// Nút gửi duyệt
document.getElementById("submitPostButton")
    .addEventListener("click", function () {
        savePost("pending");
    });


// Đăng xuất
document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";

    });


// Chạy trang
initCreatePost();