
const newsSupabase = window.supabase.createClient(
    "https://gcgrdmgzspexwxclzarn.supabase.co",
    "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8"
);

async function loadLatestNews() {
    const newsList = document.getElementById("latestNewsList");

    if (!newsList) return;

    const { data, error } = await newsSupabase
        .from("posts")
        .select("id, title, summary, created_at, cover_image")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(3);

    if (error) {
        console.error("Lỗi tải tin tức:", error);
        newsList.innerHTML = "<p>Không thể tải tin tức.</p>";
        return;
    }

    if (!data || data.length === 0) {
        newsList.innerHTML = "<p>Chưa có bài viết mới.</p>";
        return;
    }

    newsList.innerHTML = data.map(post => {
        const date = post.created_at
            ? new Date(post.created_at).toLocaleDateString("vi-VN")
            : "";

        const imageHTML = post.cover_image
            ? `
                <div class="news-card-image">
                    <img
                        src="${escapeNewsHTML(post.cover_image)}"
                        alt="${escapeNewsHTML(post.title)}"
                        loading="lazy"
                        decoding="async"
                    >
                    <div class="news-image-placeholder" hidden>
                        CHƯA CÓ ẢNH BÌA
                    </div>
                </div>
            `
            : `
                <div class="news-card-image">
                    <div class="news-image-placeholder">
                        CHƯA CÓ ẢNH BÌA
                    </div>
                </div>
            `;

        return `
            <a href="post.html?id=${encodeURIComponent(post.id)}"
               class="news-card">

                ${imageHTML}

                <div class="news-card-content">
                    <span class="news-category">TIN TỨC</span>

                    <h3>${escapeNewsHTML(post.title)}</h3>

                    <p>${escapeNewsHTML(post.summary || "")}</p>

                    <span class="news-date">${date}</span>

                    <span class="news-read-more">Đọc tiếp →</span>
                </div>

            </a>
        `;
    }).join("");

    // Hiển thị khung mặc định nếu ảnh bị lỗi tải
    newsList.querySelectorAll(".news-card-image img").forEach(img => {
        img.addEventListener("error", function () {
            this.hidden = true;
            const placeholder = this.nextElementSibling;
            if (placeholder) placeholder.hidden = false;
        });
    });
}

function escapeNewsHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

loadLatestNews();
