
const newsPageSupabase = window.supabase.createClient(
    "https://gcgrdmgzspexwxclzarn.supabase.co",
    "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8"
);

async function loadNewsPage() {
    const newsList = document.getElementById("newsList");

    if (!newsList) return;

    const { data, error } = await newsPageSupabase
        .from("posts")
        .select("id, title, summary, created_at, cover_image")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Lỗi tải danh sách tin tức:", error);
        newsList.innerHTML = `
            <p class="news-list-message">
                Hiện chưa thể tải danh sách bài viết. Vui lòng thử lại sau.
            </p>
        `;
        return;
    }

    if (!data || data.length === 0) {
        newsList.innerHTML = `
            <p class="news-list-message">
                Hiện chưa có bài viết nào được đăng.
            </p>
        `;
        return;
    }

    newsList.innerHTML = data.map(post => {
        const date = post.created_at
            ? new Date(post.created_at).toLocaleDateString("vi-VN")
            : "";

        const imageHTML = post.cover_image
            ? `
                <div class="news-list-image">
                    <img
                        src="${escapeNewsPageHTML(post.cover_image)}"
                        alt="${escapeNewsPageHTML(post.title || "Ảnh bìa bài viết")}"
                        loading="lazy"
                        decoding="async"
                    >
                    <div class="news-list-placeholder" hidden>
                        CHƯA CÓ ẢNH BÌA
                    </div>
                </div>
            `
            : `
                <div class="news-list-image">
                    <div class="news-list-placeholder">
                        CHƯA CÓ ẢNH BÌA
                    </div>
                </div>
            `;

        return `
            <a class="news-list-card"
               href="post.html?id=${encodeURIComponent(post.id)}">

                ${imageHTML}

                <div class="news-list-card-content">
                    <span class="news-list-label">TIN TỨC</span>

                    <h3>${escapeNewsPageHTML(post.title || "Không có tiêu đề")}</h3>

                    <p>${escapeNewsPageHTML(post.summary || "")}</p>

                    <div class="news-list-card-footer">
                        <span class="news-list-date">${date}</span>
                        <span class="news-list-read-more">Đọc tiếp →</span>
                    </div>
                </div>
            </a>
        `;
    }).join("");

    // Nếu ảnh không tải được, hiện khung ảnh mặc định
    newsList.querySelectorAll(".news-list-image img").forEach(img => {
        img.addEventListener("error", function () {
            this.hidden = true;

            const placeholder = this.nextElementSibling;

            if (placeholder) {
                placeholder.hidden = false;
            }
        });
    });
}

function escapeNewsPageHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

loadNewsPage();
