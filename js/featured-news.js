
const featuredSupabase = window.supabase.createClient(
    "https://gcgrdmgzspexwxclzarn.supabase.co",
    "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8"
);

async function loadFeaturedNews() {
    const card = document.getElementById("featuredNewsCard");
    const imageBox = document.getElementById("featuredNewsImage");
    const contentBox = document.getElementById("featuredNewsContent");

    if (!card || !imageBox || !contentBox) return;

    const { data: post, error } = await featuredSupabase
        .from("posts")
        .select("id, title, summary, cover_image, created_at")
        .eq("status", "approved")
        .eq("is_featured", true)
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("Lỗi tải tin nổi bật:", error);
        contentBox.innerHTML = `
            <span class="news-category">TIN NỔI BẬT</span>
            <h3>Chưa thể tải tin nổi bật</h3>
            <p>Vui lòng quay lại sau.</p>
        `;
        card.removeAttribute("href");
        return;
    }

    if (!post) {
        imageBox.innerHTML = `
            <div class="featured-image-placeholder">
                CHƯA CÓ TIN NỔI BẬT
            </div>
        `;

        contentBox.innerHTML = `
            <span class="news-category">TIN NỔI BẬT</span>
            <h3>Những thông tin mới nhất</h3>
            <p>Hiện chưa có bài viết được chọn làm tin nổi bật.</p>
            <span class="text-link">Xem tin tức →</span>
        `;

        card.href = "news.html";
        return;
    }

    card.href = `post.html?id=${encodeURIComponent(post.id)}`;

    if (post.cover_image) {
        imageBox.innerHTML = `
            <img
                src="${escapeFeaturedHTML(post.cover_image)}"
                alt="${escapeFeaturedHTML(post.title)}"
                loading="eager"
                decoding="async"
            >
        `;

        const image = imageBox.querySelector("img");

        image.addEventListener("error", () => {
            imageBox.innerHTML = `
                <div class="featured-image-placeholder">
                    CHƯA CÓ ẢNH BÌA
                </div>
            `;
        });
    } else {
        imageBox.innerHTML = `
            <div class="featured-image-placeholder">
                CHƯA CÓ ẢNH BÌA
            </div>
        `;
    }

    const date = post.created_at
        ? new Date(post.created_at).toLocaleDateString("vi-VN")
        : "";

    contentBox.innerHTML = `
        <span class="news-category">TIN NỔI BẬT</span>

        <h3>${escapeFeaturedHTML(post.title || "Không có tiêu đề")}</h3>

        <p>${escapeFeaturedHTML(post.summary || "")}</p>

        <span class="featured-date">${date}</span>

        <span class="text-link">Đọc bài viết →</span>
    `;
}

function escapeFeaturedHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

loadFeaturedNews();
