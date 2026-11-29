const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;
let currentPost = null;

const postTitle = document.getElementById("postTitle");
const postCategory = document.getElementById("postCategory");
const postSummary = document.getElementById("postSummary");
const postContent = document.getElementById("postContent");
const editPostMessage = document.getElementById("editPostMessage");

function showMessage(message, isError = false) {
    editPostMessage.textContent = message;
    editPostMessage.style.color = isError ? "red" : "green";
}

async function initAdminEditPost() {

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
            .select("full_name, role")
            .eq("id", currentUser.id)
            .single();

    if (profileError || !profile || profile.role !== "admin") {
        alert("Bạn không có quyền truy cập trang này.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");

    if (!postId) {
        showMessage("Không tìm thấy mã bài viết.", true);
        disableForm();
        return;
    }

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
        disableForm();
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
        .select("id, title, summary, content, category_id, status")
        .eq("id", postId)
        .single();

    if (error || !data) {
        showMessage("Không tìm thấy bài viết.", true);
        disableForm();
        return;
    }

    currentPost = data;

    postTitle.value = data.title || "";
    postSummary.value = data.summary || "";
    postContent.value = data.content || "";
    postCategory.value = data.category_id || "";
}

function disableForm() {
    postTitle.disabled = true;
    postCategory.disabled = true;
    postSummary.disabled = true;
    postContent.disabled = true;

    document.getElementById("saveChangesButton").disabled = true;
}

async function saveChanges() {

    if (!currentPost) {
        showMessage("Không có bài viết để cập nhật.", true);
        return;
    }

    const title = postTitle.value.trim();
    const categoryId = postCategory.value;
    const summary = postSummary.value.trim();
    const content = postContent.value.trim();

    if (!title || !categoryId || !content) {
        showMessage(
            "Vui lòng nhập đầy đủ tiêu đề, chuyên mục và nội dung.",
            true
        );
        return;
    }

    const button = document.getElementById("saveChangesButton");

    button.disabled = true;

    showMessage("Đang lưu thay đổi...");

    const { error } = await supabaseClient
        .from("posts")
        .update({
            title: title,
            category_id: categoryId,
            summary: summary,
            content: content,
            updated_at: new Date().toISOString()
        })
        .eq("id", currentPost.id);

    button.disabled = false;

    if (error) {
        showMessage(
            "Không thể cập nhật bài viết: " + error.message,
            true
        );
        return;
    }

    showMessage("Đã lưu thay đổi thành công.");

    setTimeout(() => {
        window.location.href = "manage-posts.html";
    }, 1500);
}

document.getElementById("saveChangesButton").addEventListener(
    "click",
    saveChanges
);

document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    }
);

initAdminEditPost();