const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Kiểm tra quyền quản trị viên
async function initManageCategories() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        window.location.href = "index.html";
        return;
    }

    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", userData.user.id)
        .single();

    if (error || !profile || profile.role !== "admin") {
        alert("Bạn không có quyền truy cập trang này.");
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    await loadCategories();
}

// Tải danh sách chuyên mục
async function loadCategories() {
    const categoryList = document.getElementById("categoryList");

    categoryList.innerHTML =
        '<tr><td colspan="3">Đang tải dữ liệu...</td></tr>';

    const { data: categories, error } = await supabaseClient
        .from("categories")
        .select("id, name")
        .order("name");

    if (error) {
        categoryList.innerHTML =
            '<tr><td colspan="3">Không tải được chuyên mục.</td></tr>';
        console.error(error);
        return;
    }

    if (!categories || categories.length === 0) {
        categoryList.innerHTML =
            '<tr><td colspan="3">Chưa có chuyên mục nào.</td></tr>';
        return;
    }

    categoryList.replaceChildren();

    categories.forEach((category, index) => {
        const row = document.createElement("tr");

        const numberCell = document.createElement("td");
        numberCell.textContent = index + 1;

        const nameCell = document.createElement("td");
        nameCell.textContent = category.name;

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Sửa";
        editButton.addEventListener("click", () => editCategory(category));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Xóa";
        deleteButton.style.marginLeft = "8px";
        deleteButton.addEventListener("click", () => deleteCategory(category));

        actionCell.append(editButton, deleteButton);
        row.append(numberCell, nameCell, actionCell);
        categoryList.appendChild(row);
    });
}

// Thêm chuyên mục
async function addCategory() {
    const name = prompt("Nhập tên chuyên mục mới:");

    if (name === null) return;

    const cleanName = name.trim();

    if (!cleanName) {
        alert("Tên chuyên mục không được để trống.");
        return;
    }

    // Tạo slug không dấu từ tên chuyên mục
    const slug = cleanName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const { error } = await supabaseClient
        .from("categories")
        .insert({
            name: cleanName,
            slug: slug
        });

    if (error) {
        alert("Không thể thêm chuyên mục: " + error.message);
        return;
    }

    alert("Đã thêm chuyên mục thành công.");
    await loadCategories();
}

// Sửa chuyên mục
async function editCategory(category) {
    const name = prompt("Nhập tên chuyên mục mới:", category.name);

    if (name === null) return;

    const cleanName = name.trim();

    if (!cleanName) {
        alert("Tên chuyên mục không được để trống.");
        return;
    }

    // Tạo slug mới từ tên chuyên mục
    const slug = cleanName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const { error } = await supabaseClient
        .from("categories")
        .update({
            name: cleanName,
            slug: slug
        })
        .eq("id", category.id);

    if (error) {
        alert("Không thể sửa chuyên mục: " + error.message);
        return;
    }

    alert("Đã cập nhật chuyên mục thành công.");
    await loadCategories();
}

// Xóa chuyên mục
async function deleteCategory(category) {
    const confirmed = confirm(
        'Bạn có chắc chắn muốn xóa chuyên mục "' +
        category.name +
        '" không?'
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("categories")
        .delete()
        .eq("id", category.id);

    if (error) {
        alert(
            "Không thể xóa chuyên mục. Có thể chuyên mục đang được bài viết sử dụng.\n" +
            error.message
        );
        return;
    }

    alert("Đã xóa chuyên mục thành công.");
    await loadCategories();
}

// Gắn sự kiện
document.getElementById("addCategoryButton")
    .addEventListener("click", addCategory);

document.getElementById("logoutButton")
    .addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

initManageCategories();