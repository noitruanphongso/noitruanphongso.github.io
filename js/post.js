
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// TẢI BÀI VIẾT CHI TIẾT
async function loadPost() {
    const postDetail = document.getElementById("postDetail");

    if (!postDetail) return;

    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");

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

        <div id="relatedPosts"></div>
    `;

    const coverImage = postDetail.querySelector(
        ".post-detail-cover img"
    );

    if (coverImage) {
        coverImage.addEventListener("error", function () {
            this.parentElement.remove();
        });
    }

    // TẢI 3 BÀI VIẾT KHÁC
    await loadRelatedPosts(postId);
}


// TẢI DANH SÁCH BÀI VIẾT KHÁC
async function loadRelatedPosts(currentPostId) {
    const container = document.getElementById("relatedPosts");

    if (!container) return;

    const { data: posts, error } = await supabaseClient
        .from("posts")
        .select("id, title, summary, created_at, cover_image")
        .eq("status", "approved")
        .neq("id", currentPostId)
        .order("created_at", { ascending: false })
        .limit(3);

    if (error) {
        console.error("Lỗi tải bài viết khác:", error);
        return;
    }

    if (!posts || posts.length === 0) return;

    const fromTeacher =
        new URLSearchParams(window.location.search).get("from") === "teacher";

    const articlesHTML = posts.map(post => {
        const date = post.created_at
            ? new Date(post.created_at).toLocaleDateString("vi-VN")
            : "";

        const imageHTML = post.cover_image
            ? `
                <img
                    src="${escapeHTML(post.cover_image)}"
                    alt="${escapeHTML(post.title)}"
                    onerror="this.style.display='none'"
                >
            `
            : `
                <div class="related-post-placeholder">
                    ANPHONGSÔ
                </div>
            `;

        const url = new URL(window.location.href);
        url.search = "";
        url.searchParams.set("id", post.id);

        if (fromTeacher) {
            url.searchParams.set("from", "teacher");
        }

        return `
            <a href="${escapeHTML(url.toString())}"
               class="related-post-card">

                <div class="related-post-image">
                    ${imageHTML}
                </div>

                <div class="related-post-info">
                    <span class="related-post-date">${date}</span>

                    <h3>${escapeHTML(post.title || "Không có tiêu đề")}</h3>

                    <span class="related-post-link">
                        Đọc tiếp →
                    </span>
                </div>

            </a>
        `;
    }).join("");

    container.innerHTML = `
        <section class="related-posts">

            <div class="related-posts-heading">
                <span class="related-posts-label">
                    KHÁM PHÁ THÊM
                </span>

                <h2>Bài viết khác</h2>

                <p>
                    Tiếp tục theo dõi những tin tức và hoạt động
                    khác từ Nhà Nội Trú Anphongsô.
                </p>
            </div>

            <div class="related-posts-grid">
                ${articlesHTML}
            </div>

        </section>
    `;
}


// LÀM SẠCH NỘI DUNG HTML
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
