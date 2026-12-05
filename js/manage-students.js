
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Danh sách dữ liệu học sinh và lớp
let allStudents = [];
let allClasses = [];
// Tải danh sách lớp từ Supabase
async function loadClasses() {
    const { data: classes, error } = await supabaseClient
        .from("school_classes")
        .select("id, class_code, class_name, academic_year")
        .eq("is_active", true)
        .order("academic_year", { ascending: false })
        .order("class_code", { ascending: true });

    if (error) {
        console.error("Lỗi tải danh sách lớp:", error);
        alert("Không thể tải danh sách lớp.");
        return;
    }

    allClasses = classes || [];

    // Đổ dữ liệu vào ô chọn lớp khi thêm học sinh
    const studentClass = document.getElementById("studentClass");

    studentClass.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Chọn lớp";
    studentClass.appendChild(defaultOption);

    allClasses.forEach(classItem => {
        const option = document.createElement("option");

        option.value = classItem.id;
        option.textContent =
            `${classItem.class_name} (${classItem.academic_year})`;

        studentClass.appendChild(option);
    });

    // Đổ dữ liệu vào bộ lọc lớp
    const classFilter = document.getElementById("classFilter");

    classFilter.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "Tất cả các lớp";
    classFilter.appendChild(allOption);

    allClasses.forEach(classItem => {
        const option = document.createElement("option");

        option.value = classItem.id;
        option.textContent =
            `${classItem.class_name} (${classItem.academic_year})`;

        classFilter.appendChild(option);
    });
}

// Kiểm tra quyền quản trị viên
async function initManageStudents() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    console.log("Kiểm tra người dùng:", userData.user);
console.log("Lỗi người dùng:", userError);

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

    console.log("Thông tin hồ sơ:", profile);
console.log("Lỗi truy vấn hồ sơ:", profileError);

if (
    profileError ||
    !profile ||
    profile.role !== "admin" ||
    profile.is_active === false
) {
    alert(
        "Lỗi kiểm tra quyền Admin:\n" +
        "Role: " + (profile?.role || "Không tìm thấy") +
        "\nIs active: " + profile?.is_active +
        "\nLỗi: " + (profileError?.message || "Không có")
    );

    window.location.href = "index.html";
    return;
}

    document.getElementById("adminName").textContent =
        profile.full_name || "Quản trị viên";
        await loadClasses();
}

// Đăng xuất
document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    }
);

// Khởi chạy
initManageStudents();
