const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;
let currentPost = null;
// KHỞI TẠO TRÌNH SOẠN THẢO TINYMCE
const editorReady = tinymce.init({
    selector: "#postContent",
    height: 500,
    menubar: true,
    plugins: "lists link image table code",
    toolbar: "undo redo | blocks | bold italic underline | alignleft aligncenter alignright | bullist numlist | link image table | code",
    language: "vi"
});

const postTitle = document.getElementById("postTitle");
const postCategory = document.getElementById("postCategory");
const postSummary = document.getElementById("postSummary");
const postContent = document.getElementById("postContent");
const editPostMessage = document.getElementById("editPostMessage");

function showMessage(message, isError = false) {
    editPostMessage.textContent = message;
    editPostMessage.style.color = isError ? "red" : "green";
}

async function initEditPost() {

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    currentUser = userData.user;

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active, must_change_password")
            .eq("id", currentUser.id)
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

    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");

    if (!postId) {
        showMessage("Không tìm thấy mã bài viết.", true);
        disableForm();
        return;
    }

    await editorReady;
    await loadCategories();
    await loadPost(postId);
}

async function loadCategories() {

    const { data, error } = await supabaseClient
        .from("categories")
        .select("id, name")
        .order("name");

    if (error) {
        showMessage("Không tải được danh sách chuyên mục.", true);
        return;
    }

    postCategory.innerHTML = '<option value="">Chọn chuyên mục</option>';

    data.forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;
        postCategory.appendChild(option);
    });
}

async function loadPost(postId) {

    const { data, error } = await supabaseClient
        .from("posts")
        .select("id, title, summary, content, category_id, status, author_id")
        .eq("id", postId)
        .eq("author_id", currentUser.id)
        .single();

    if (error || !data) {
        showMessage("Không tìm thấy bài viết hoặc bạn không có quyền truy cập.", true);
        disableForm();
        return;
    }

    if (!["draft", "revision"].includes(data.status)) {
        showMessage("Bài viết này hiện không thể chỉnh sửa.", true);
        disableForm();
        return;
    }

    currentPost = data;

    postTitle.value = data.title || "";
    postSummary.value = data.summary || "";
    tinymce.get("postContent").setContent(data.content || "");
    postCategory.value = data.category_id || "";
}

function disableForm() {
    postTitle.disabled = true;
    postCategory.disabled = true;
    postSummary.disabled = true;

    const editor = tinymce.get("postContent");

    if (editor) {
        editor.mode.set("readonly");
    }

    document.getElementById("saveChangesButton").disabled = true;
    document.getElementById("submitChangesButton").disabled = true;
}

async function updatePost(newStatus) {

    if (!currentPost) {
        showMessage("Không có bài viết để cập nhật.", true);
        return;
    }

    const title = postTitle.value.trim();
    const categoryId = postCategory.value;
    const summary = postSummary.value.trim();
    const content = tinymce.get("postContent").getContent().trim();

    if (!title || !categoryId || !content) {
        showMessage("Vui lòng nhập đầy đủ tiêu đề, chuyên mục và nội dung.", true);
        return;
    }

    const button = newStatus === "draft"
        ? document.getElementById("saveChangesButton")
        : document.getElementById("submitChangesButton");

    button.disabled = true;

    showMessage("Đang lưu thay đổi...");

    const { data, error } = await supabaseClient
        .from("posts")
        .update({
            title: title,
            category_id: categoryId,
            summary: summary,
            content: content,
            status: newStatus,
            updated_at: new Date().toISOString()
        })
        .eq("id", currentPost.id)
        .select("id")
        .single();

    button.disabled = false;

    if (error) {
        showMessage("Không thể cập nhật bài viết: " + error.message, true);
        return;
    }

    currentPost.status = newStatus;

    if (newStatus === "pending") {
        showMessage("Đã cập nhật và gửi bài viết đi duyệt thành công.");

        disableForm();

        setTimeout(() => {
            window.location.href = "my-posts.html";
        }, 1500);

    } else {
        showMessage("Đã lưu thay đổi thành công.");
    }
}

document.getElementById("saveChangesButton").addEventListener("click", () => {
    updatePost("draft");
});

document.getElementById("submitChangesButton").addEventListener("click", () => {
    updatePost("pending");
});

document.getElementById("logoutButton").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    window.location.href = "index.html";
});

initEditPost();