
// ==========================================
// 1. KẾT NỐI SUPABASE
// ==========================================

// Thay hai giá trị bên dưới bằng đúng giá trị
// SUPABASE_URL và SUPABASE_ANON_KEY trong file
// js/manage-students.js của dự án.

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_ANON_KEY = "DÁN GIÁ TRỊ SUPABASE_KEY Ở FILE manage-students.js VÀO ĐÂY";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// ==========================================
// 2. KIỂM TRA QUYỀN QUẢN TRỊ VIÊN
// ==========================================

async function initManageClasses() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        alert("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại.");
        window.location.href = "index.html";
        return;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active")
            .eq("id", userData.user.id)
            .single();

    if (
        profileError ||
        !profile ||
        profile.role !== "admin" ||
        profile.is_active === false
    ) {
        alert("Bạn không có quyền truy cập trang quản lý lớp học.");
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";

    await loadClasses();
}

// ==========================================
// 3. TẢI DANH SÁCH LỚP HỌC
// ==========================================

let allClasses = [];
let editingClassId = null;

async function loadClasses() {
    const classList = document.getElementById("classList");

    classList.innerHTML = `
        <tr>
            <td colspan="6">Đang tải danh sách lớp học...</td>
        </tr>
    `;

    const { data, error } = await supabaseClient
        .from("school_classes")
        .select("id, class_code, class_name, academic_year, is_active")
        .order("academic_year", { ascending: false })
        .order("class_code", { ascending: true });

    if (error) {
        console.error("Lỗi tải danh sách lớp:", error);

        classList.innerHTML = `
            <tr>
                <td colspan="6">Không thể tải danh sách lớp học.</td>
            </tr>
        `;
        return;
    }

    allClasses = data || [];

    loadAcademicYearOptions();
    renderClasses();
}

// ==========================================
// 4. TẠO DANH SÁCH NĂM HỌC
// ==========================================

function loadAcademicYearOptions() {
    const yearFilter = document.getElementById("academicYearFilter");
    const selectedYear = yearFilter.value;

    const years = [
        ...new Set(allClasses.map(item => item.academic_year))
    ].sort().reverse();

    yearFilter.innerHTML = `
        <option value="">Tất cả năm học</option>
        ${years.map(year => `
            <option value="${year}">${year}</option>
        `).join("")}
    `;

    if (years.includes(selectedYear)) {
        yearFilter.value = selectedYear;
    }
}

// ==========================================
// 5. HIỂN THỊ DANH SÁCH LỚP
// ==========================================

function renderClasses() {
    const classList = document.getElementById("classList");

    const selectedYear =
        document.getElementById("academicYearFilter").value;

    const selectedStatus =
        document.getElementById("classStatusFilter").value;

    const filteredClasses = allClasses.filter(item => {
        const matchYear =
            !selectedYear || item.academic_year === selectedYear;

        const matchStatus =
            selectedStatus === "" ||
            String(item.is_active) === selectedStatus;

        return matchYear && matchStatus;
    });

    if (filteredClasses.length === 0) {
        classList.innerHTML = `
            <tr>
                <td colspan="6">Chưa có lớp học phù hợp.</td>
            </tr>
        `;
        return;
    }

    classList.innerHTML = filteredClasses.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.class_code || "")}</td>
            <td>${escapeHTML(item.class_name || "")}</td>
            <td>${escapeHTML(item.academic_year || "")}</td>
            <td>
                ${item.is_active ? "Đang hoạt động" : "Ngừng hoạt động"}
            </td>
            <td>
    <button
        type="button"
        class="edit-class-button"
        data-id="${item.id}">
        Sửa
    </button>
    <button
    type="button"
    class="toggle-class-status-button"
    data-id="${item.id}">
    ${item.is_active ? "Ngừng hoạt động" : "Kích hoạt lại"}
</button>
</td>
        </tr>
    `).join("");
}

// ==========================================
// 6. BẢO VỆ NỘI DUNG HIỂN THỊ
// ==========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ==========================================
// 7. SỰ KIỆN LỌC DANH SÁCH
// ==========================================

document.getElementById("academicYearFilter")
    .addEventListener("change", renderClasses);

document.getElementById("classStatusFilter")
    .addEventListener("change", renderClasses);

// ==========================================
// 8. ĐĂNG XUẤT
// ==========================================

document.getElementById("logoutButton")
    .addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    });

// ==========================================
// 9. KHỞI ĐỘNG TRANG
// ==========================================


// ==========================================
// 10. MỞ VÀ ĐÓNG BIỂU MẪU LỚP HỌC
// ==========================================

const classModal = document.getElementById("classModal");
const classForm = document.getElementById("classForm");

function openClassModal() {
    editingClassId = null;

document.getElementById("classAcademicYear").disabled = false;
    classForm.reset();

    document.getElementById("classModalTitle").textContent =
        "Thêm lớp học";

    document.getElementById("classFormMessage").textContent = "";

    // Tự chọn năm học mới nhất đang có trong hệ thống
    const years = allClasses
        .map(item => item.academic_year)
        .sort()
        .reverse();

    document.getElementById("classAcademicYear").value =
        years[0] || "2026-2027";

    document.getElementById("classIsActive").value = "true";

    classModal.style.display = "flex";
}
function openEditClassModal(classId) {
    const classItem = allClasses.find(item => item.id === classId);

    if (!classItem) {
        alert("Không tìm thấy thông tin lớp học.");
        return;
    }

    editingClassId = classItem.id;

    document.getElementById("classModalTitle").textContent =
        "Sửa thông tin lớp học";

    document.getElementById("classFormMessage").textContent = "";

    document.getElementById("classCode").value =
        classItem.class_code || "";

    document.getElementById("className").value =
        classItem.class_name || "";

    document.getElementById("classAcademicYear").value =
        classItem.academic_year || "";

    document.getElementById("classAcademicYear").disabled = true;

    document.getElementById("classIsActive").value =
        String(classItem.is_active);

    classModal.style.display = "flex";
}

function closeClassModal() {
    classModal.style.display = "none";
    classForm.reset();

    editingClassId = null;

    document.getElementById("classAcademicYear").disabled = false;

    document.getElementById("classModalTitle").textContent =
        "Thêm lớp học";

    document.getElementById("classFormMessage").textContent = "";
}

document.getElementById("addClassButton")
    .addEventListener("click", openClassModal);
    async function toggleClassStatus(classId) {
    const classItem = allClasses.find(item => item.id === classId);

    if (!classItem) {
        alert("Không tìm thấy lớp học.");
        return;
    }

    const newStatus = !classItem.is_active;

    const action = newStatus
        ? "kích hoạt lại"
        : "ngừng hoạt động";

    const confirmed = confirm(
        `Bạn có chắc chắn muốn ${action} lớp ${classItem.class_name}?`
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("school_classes")
        .update({ is_active: newStatus })
        .eq("id", classId);

    if (error) {
        console.error("Lỗi cập nhật trạng thái lớp:", error);
        alert("Không thể cập nhật trạng thái lớp học.");
        return;
    }

    alert(`Đã ${action} lớp học thành công!`);

    await loadClasses();
}
    document.getElementById("classList")
    .addEventListener("click", function (event) {
        const editButton = event.target.closest(".edit-class-button");

if (editButton) {
    const classId = editButton.dataset.id;
    openEditClassModal(classId);
    return;
}

const toggleButton = event.target.closest(".toggle-class-status-button");

if (toggleButton) {
    const classId = toggleButton.dataset.id;
    toggleClassStatus(classId);
}
    });

document.getElementById("closeClassModal")
    .addEventListener("click", closeClassModal);

document.getElementById("cancelClassModal")
    .addEventListener("click", closeClassModal);

// Khởi động trang

// ==========================================
// 11. LƯU LỚP HỌC MỚI
// ==========================================

classForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("classFormMessage");
    const saveButton = document.getElementById("saveClassButton");

    const classCode = document.getElementById("classCode")
        .value.trim().toUpperCase();

    const className = document.getElementById("className")
        .value.trim();

    const academicYear = document.getElementById("classAcademicYear")
        .value.trim();

    const isActive = document.getElementById("classIsActive")
        .value === "true";

    if (!/^\d{4}-\d{4}$/.test(academicYear)) {
        message.textContent = "Năm học phải có dạng 2026-2027.";
        return;
    }

    const years = academicYear.split("-");

    if (Number(years[1]) !== Number(years[0]) + 1) {
        message.textContent = "Năm học không hợp lệ.";
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Đang lưu...";
    message.textContent = "";

    let result;

if (editingClassId) {
    result = await supabaseClient
        .from("school_classes")
        .update({
            class_code: classCode,
            class_name: className,
            is_active: isActive
        })
        .eq("id", editingClassId);
} else {
    result = await supabaseClient
        .from("school_classes")
        .insert([{
            class_code: classCode,
            class_name: className,
            academic_year: academicYear,
            is_active: isActive
        }]);
}

const { error } = result;

    saveButton.disabled = false;
    saveButton.textContent = "Lưu lớp học";

    if (error) {
        console.error("Lỗi thêm lớp học:", error);
        message.textContent =
            "Không thể thêm lớp học. Có thể mã lớp đã tồn tại hoặc bạn không có quyền thực hiện.";
        return;
    }

    alert("Đã thêm lớp học thành công!");

    closeClassModal();
    await loadClasses();
});

initManageClasses();

