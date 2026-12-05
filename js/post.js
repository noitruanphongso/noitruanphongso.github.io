
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

async function loadPost() {
    const postDetail = document.getElementById("postDetail");

    if (!postDetail) return;

    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");
    // Điều chỉnh đường dẫn quay lại theo nơi truy cập
const backLink = document.querySelector(".post-back-link");

if (backLink && params.get("from") === "teacher") {
    backLink.href = "my-posts.html";
    backLink.textContent = "← Quay lại bài viết của tôi";
}

    if (!postId) {
        postDetail.innerHTML = "<p>Không tìm thấy mã bài viết.</p>";
        return;
    }

    const { data: post, error } = await supabaseClient
        .from("posts")
        .select("id, title, summary, content, created_at, cover_image")
        .eq("id", postId)
        .eq("status", "approved")
        .single();

    if (error || !post) {
        postDetail.innerHTML =
            "<p>Bài viết không tồn tại hoặc chưa được duyệt.</p>";

        console.error("Lỗi tải bài viết:", error);
        return;
    }

    const date = post.created_at
        ? new Date(post.created_at).toLocaleDateString("vi-VN")
        : "";

    const coverHTML = post.cover_image
        ? `
            <div class="post-detail-cover">
                <img
                    src="${escapeHTML(post.cover_image)}"
                    alt="${escapeHTML(post.title || "Ảnh bìa bài viết")}"
                >
            </div>
        `
        : "";

    postDetail.innerHTML = `
        ${coverHTML}

        <h1>${escapeHTML(post.title || "Không có tiêu đề")}</h1>

        <p class="post-detail-date">${date}</p>

        ${post.summary ? `
            <div class="post-detail-summary">
                ${escapeHTML(post.summary)}
            </div>
        ` : ""}

        <div class="post-detail-content">
            ${post.content || ""}
        </div>
    `;

    // Nếu ảnh bìa không tải được, ẩn khung ảnh
    const coverImage = postDetail.querySelector(".post-detail-cover img");

    if (coverImage) {
        coverImage.addEventListener("error", function () {
            this.parentElement.remove();
        });
    }
}

function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

loadPost();
