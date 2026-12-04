
const newsSupabase = window.supabase.createClient(
    "https://gcgrdmgzspexwxclzarn.supabase.co",
    "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8"
);

async function loadLatestNews() {
    const newsList = document.getElementById("latestNewsList");

    if (!newsList) return;

    const { data, error } = await newsSupabase
        .from("posts")
        .select("id, title, summary, created_at")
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

        const summary = post.summary || "";

        return `
            <a href="post.html?id=${encodeURIComponent(post.id)}"
               class="news-card">

                <div class="news-card-content">
                    <span class="news-category">TIN TỨC</span>

                    <h3>${escapeNewsHTML(post.title)}</h3>

                    <p>${escapeNewsHTML(summary)}</p>

                    <span class="news-date">${date}</span>

                    <span class="text-link">Đọc tiếp →</span>
                </div>

            </a>
        `;
    }).join("");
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
