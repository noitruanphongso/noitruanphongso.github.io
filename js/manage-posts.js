const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let allPosts = [];
const POSTS_PER_PAGE = 10;
let currentPage = 1;
let teacherMap = {};
let categoryMap = {};

// Kiểm tra quyền quản trị viên
async function initManagePosts() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role")
            .eq("id", userData.user.id)
            .single();

    if (profileError || !profile || profile.role !== "admin") {
        alert("Bạn không có quyền truy cập trang này.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    // Gắn sự kiện tìm kiếm và lọc
    document.getElementById("searchPost")
    .addEventListener("input", () => {
        currentPage = 1;
        renderPosts();
    });

    document.getElementById("filterStatus")
    .addEventListener("change", () => {
        currentPage = 1;
        renderPosts();
    });

    document.getElementById("filterCategory")
    .addEventListener("change", () => {
        currentPage = 1;
        renderPosts();
    });

    document.getElementById("filterAuthor")
    .addEventListener("change", () => {
        currentPage = 1;
        renderPosts();
    });
    // Gắn sự kiện sắp xếp bài viết
document.getElementById("sortPosts")
    .addEventListener("change", () => {
        currentPage = 1;
        renderPosts();
    });
        // Đặt lại toàn bộ bộ lọc
document.getElementById("resetFilters")
    .addEventListener("click", () => {
        document.getElementById("searchPost").value = "";
        document.getElementById("filterStatus").value = "";
        document.getElementById("filterCategory").value = "";
        document.getElementById("filterAuthor").value = "";
        document.getElementById("sortPosts").value = "newest";

        currentPage = 1;
        renderPosts();
    });
    // Chuyển sang trang trước
    document.getElementById("prevPage")
        .addEventListener("click", () => {
            if (currentPage > 1) {
                currentPage--;
                renderPosts();
            }
        });

    // Chuyển sang trang sau
    document.getElementById("nextPage")
        .addEventListener("click", () => {
            currentPage++;
            renderPosts();
        });
    await loadAllPosts();
}

// Tải dữ liệu
async function loadAllPosts() {
    const postList = document.getElementById("managePostList");

    postList.textContent = "Đang tải dữ liệu...";

    const { data: posts, error } = await supabaseClient
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        postList.textContent = "Không tải được danh sách bài viết.";
        console.error(error);
        return;
    }

    const { data: teachers, error: teacherError } =
        await supabaseClient
            .from("profiles")
            .select("id, full_name")
            .eq("role", "teacher");

    if (teacherError) {
        postList.textContent = "Không tải được danh sách tác giả.";
        console.error(teacherError);
        return;
    }

    const { data: categories, error: categoryError } =
        await supabaseClient
            .from("categories")
            .select("id, name");

    if (categoryError) {
        postList.textContent = "Không tải được danh sách chuyên mục.";
        console.error(categoryError);
        return;
    }

    allPosts = posts || [];

    teacherMap = {};
    (teachers || []).forEach(teacher => {
        teacherMap[teacher.id] = teacher.full_name;
    });

    categoryMap = {};
    (categories || []).forEach(category => {
        categoryMap[category.id] = category.name;
    });

    // Nạp danh sách chuyên mục vào bộ lọc
    const categoryFilter = document.getElementById("filterCategory");

    categoryFilter.replaceChildren();

    const allCategories = document.createElement("option");
    allCategories.value = "";
    allCategories.textContent = "Tất cả chuyên mục";
    categoryFilter.appendChild(allCategories);

    (categories || []).forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name;
        categoryFilter.appendChild(option);
    });

    // Nạp danh sách tác giả vào bộ lọc
    const authorFilter = document.getElementById("filterAuthor");

    authorFilter.replaceChildren();

    const allAuthors = document.createElement("option");
    allAuthors.value = "";
    allAuthors.textContent = "Tất cả tác giả";
    authorFilter.appendChild(allAuthors);

    (teachers || []).forEach(teacher => {
        const option = document.createElement("option");
        option.value = teacher.id;
        option.textContent = teacher.full_name || "Không có tên";
        authorFilter.appendChild(option);
    });

    renderPosts();
}

// Hiển thị bài viết theo điều kiện lọc
function renderPosts() {
    const postList = document.getElementById("managePostList");

    const keyword = document.getElementById("searchPost")
        .value.trim().toLowerCase();

    const selectedStatus = document.getElementById("filterStatus").value;
    const selectedCategory = document.getElementById("filterCategory").value;
    const selectedAuthor = document.getElementById("filterAuthor").value;
    const sortOrder = document.getElementById("sortPosts").value;

    const filteredPosts = allPosts.filter(post => {
        const matchesKeyword =
    (post.title || "").toLowerCase().includes(keyword) ||
    (post.content || "").toLowerCase().includes(keyword);

        const matchesStatus =
            !selectedStatus || post.status === selectedStatus;

        const matchesCategory =
            !selectedCategory || post.category_id === selectedCategory;

        const matchesAuthor =
            !selectedAuthor || post.author_id === selectedAuthor;

        return matchesKeyword &&
            matchesStatus &&
            matchesCategory &&
            matchesAuthor;
    });
        document.getElementById("postResultCount").textContent =
        `Tìm thấy ${filteredPosts.length} / ${allPosts.length} bài viết`;
            const totalPages = Math.max(
        1,
        Math.ceil(filteredPosts.length / POSTS_PER_PAGE)
    );

    currentPage = Math.min(currentPage, totalPages);

    const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
    const endIndex = startIndex + POSTS_PER_PAGE;

    // Sắp xếp danh sách bài viết
filteredPosts.sort((a, b) => {
    if (sortOrder === "newest") {
        return new Date(b.created_at) - new Date(a.created_at);
    }

    if (sortOrder === "oldest") {
        return new Date(a.created_at) - new Date(b.created_at);
    }

    if (sortOrder === "title-asc") {
        return (a.title || "").localeCompare(b.title || "", "vi");
    }

    if (sortOrder === "title-desc") {
        return (b.title || "").localeCompare(a.title || "", "vi");
    }

    return 0;
});
    const paginatedPosts = filteredPosts.slice(startIndex, endIndex);

    postList.replaceChildren();
        document.getElementById("pageInfo").textContent =
        `Trang ${currentPage} / ${totalPages}`;

    document.getElementById("prevPage").disabled =
        currentPage === 1;

    document.getElementById("nextPage").disabled =
        currentPage === totalPages;

    if (filteredPosts.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Không tìm thấy bài viết phù hợp.";

        row.appendChild(cell);
        postList.appendChild(row);
        return;
    }

    const statusNames = {
        draft: "Bản nháp",
        pending: "Chờ duyệt",
        approved: "Đã duyệt",
        rejected: "Bị từ chối",
        revision: "Cần chỉnh sửa"
    };

    paginatedPosts.forEach((post, index) => {
        const row = document.createElement("tr");

        const values = [
            startIndex + index + 1,
            post.title || "Không có tiêu đề",
            teacherMap[post.author_id] || "Không xác định",
            categoryMap[post.category_id] || "Chưa phân loại",
            post.created_at
                ? new Date(post.created_at).toLocaleDateString("vi-VN")
                : "—",
            statusNames[post.status] || post.status
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // Cột thao tác
const actionCell = document.createElement("td");

// Nút chọn bài viết nổi bật
if (post.status === "approved") {
    const featuredButton = document.createElement("button");

    featuredButton.type = "button";
    featuredButton.textContent = post.is_featured
        ? "Bỏ nổi bật"
        : "Đưa lên nổi bật";

    featuredButton.style.marginRight = "6px";
    featuredButton.style.background = post.is_featured
        ? "#8B4545"
        : "#B99A62";
    featuredButton.style.color = "#FFFFFF";

    featuredButton.addEventListener("click", () => {
        toggleFeaturedPost(post, featuredButton);
    });

    actionCell.appendChild(featuredButton);
}

// Nút xem
const viewButton = document.createElement("button");
viewButton.textContent = "Xem";
viewButton.type = "button";
viewButton.addEventListener("click", () => viewPost(post));

// Nút chỉnh sửa
const editButton = document.createElement("button");
editButton.textContent = "Chỉnh sửa";
editButton.type = "button";
editButton.style.marginLeft = "6px";

editButton.addEventListener("click", () => {
    window.location.href =
        `admin-edit-post.html?id=${encodeURIComponent(post.id)}`;
});

// Nút xóa
const deleteButton = document.createElement("button");
deleteButton.textContent = "Xóa";
deleteButton.type = "button";
deleteButton.style.marginLeft = "6px";
deleteButton.addEventListener("click", () => deletePost(post));

actionCell.append(viewButton, editButton, deleteButton);
postList.appendChild(row);
row.appendChild(actionCell);
    });
}


// Xem nội dung bài viết
function viewPost(post) {
    const overlay = document.createElement("div");

    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
        z-index: 9999;
    `;

    const modal = document.createElement("div");

    modal.style.cssText = `
        background: white;
        color: #17365D;
        padding: 24px;
        border-radius: 10px;
        width: 100%;
        max-width: 700px;
        max-height: 85vh;
        overflow-y: auto;
    `;

    const title = document.createElement("h2");
    title.textContent = post.title || "Không có tiêu đề";

    const summaryHeading = document.createElement("h3");
    summaryHeading.textContent = "Tóm tắt";

    const summary = document.createElement("p");
    summary.textContent = post.summary || "Chưa có tóm tắt.";

    const contentHeading = document.createElement("h3");
    contentHeading.textContent = "Nội dung";

    const content = document.createElement("div");

    if (post.content) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(
            post.content,
            "text/html"
        );

        const allowedTags = [
            "P", "BR", "STRONG", "B", "EM", "I",
            "U", "S", "H1", "H2", "H3", "H4",
            "UL", "OL", "LI", "BLOCKQUOTE",
            "A", "IMG", "SPAN", "DIV", "CODE",
            "PRE", "TABLE", "THEAD", "TBODY",
            "TR", "TH", "TD"
        ];

        doc.body.querySelectorAll("*").forEach(element => {
            if (!allowedTags.includes(element.tagName)) {
                element.replaceWith(...element.childNodes);
                return;
            }

            [...element.attributes].forEach(attr => {
                const name = attr.name.toLowerCase();

                if (
                    !["src", "alt", "width", "height",
                      "href", "title", "style"].includes(name)
                ) {
                    element.removeAttribute(attr.name);
                }

                if (
                    ["src", "href"].includes(name) &&
                    !/^https:\/\//i.test(attr.value)
                ) {
                    element.removeAttribute(attr.name);
                }
            });
        });

        content.append(...doc.body.childNodes);
    } else {
        content.textContent = "Chưa có nội dung.";
    }

    content.querySelectorAll("img").forEach(img => {
        img.style.maxWidth = "100%";
        img.style.height = "auto";
        img.style.display = "block";
        img.style.margin = "15px auto";
    });

    const closeButton = document.createElement("button");
    closeButton.textContent = "Đóng";
    closeButton.type = "button";
    closeButton.style.marginTop = "16px";

    closeButton.addEventListener("click", () => overlay.remove());

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            overlay.remove();
        }
    });

    modal.append(
        title,
        summaryHeading,
        summary,
        contentHeading,
        content,
        closeButton
    );

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

// Chọn hoặc bỏ chọn bài viết nổi bật
async function toggleFeaturedPost(post, button) {
    if (post.status !== "approved") {
        alert("Chỉ bài viết đã được duyệt mới có thể đưa lên Tin nổi bật.");
        return;
    }

    button.disabled = true;

    const previousFeatured = allPosts.find(
        item => item.is_featured === true &&
                item.status === "approved"
    );

    // Nếu bài hiện tại đang nổi bật: bỏ nổi bật
    if (post.is_featured) {
        const { error } = await supabaseClient
            .from("posts")
            .update({ is_featured: false })
            .eq("id", post.id)
            .eq("status", "approved");

        if (error) {
            console.error(error);
            alert("Không thể bỏ Tin nổi bật: " + error.message);
            button.disabled = false;
            return;
        }

        alert("Đã bỏ bài viết khỏi Tin nổi bật.");
        await loadAllPosts();
        return;
    }

    // Bỏ trạng thái nổi bật của bài cũ trước
    if (previousFeatured) {
        const { error: removeError } = await supabaseClient
            .from("posts")
            .update({ is_featured: false })
            .eq("id", previousFeatured.id);

        if (removeError) {
            console.error(removeError);
            alert("Không thể thay đổi bài viết nổi bật: " + removeError.message);
            button.disabled = false;
            return;
        }
    }

    // Đưa bài viết mới lên nổi bật
    const { error: featureError } = await supabaseClient
        .from("posts")
        .update({ is_featured: true })
        .eq("id", post.id)
        .eq("status", "approved");

    if (featureError) {
        console.error(featureError);

        // Khôi phục bài nổi bật cũ nếu thao tác mới thất bại
        if (previousFeatured) {
            await supabaseClient
                .from("posts")
                .update({ is_featured: true })
                .eq("id", previousFeatured.id);
        }

        alert("Không thể đưa bài viết lên Tin nổi bật: " + featureError.message);
        button.disabled = false;
        return;
    }

    alert("Đã cập nhật Tin nổi bật thành công!");
    await loadAllPosts();
}
// Xóa bài viết
async function deletePost(post) {
    const confirmed = confirm(
        `Bạn có chắc chắn muốn xóa bài viết "${post.title}" không?\n\nThao tác này không thể hoàn tác.`
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("posts")
        .delete()
        .eq("id", post.id);

    if (error) {
        alert("Không thể xóa bài viết. Vui lòng thử lại.");
        console.error(error);
        return;
    }

    alert("Đã xóa bài viết thành công!");

    await loadAllPosts();
}

// Đăng xuất
document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    }
);

initManagePosts();