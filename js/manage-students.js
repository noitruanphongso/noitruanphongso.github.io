
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Danh sách dữ liệu học sinh và lớp
let allStudents = [];
let allClasses = [];
let currentAcademicYear = null;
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
    // Xác định năm học mới nhất
currentAcademicYear = allClasses.length > 0
    ? allClasses[0].academic_year
    : null;

console.log("Năm học hiện tại:", currentAcademicYear);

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

// Tải danh sách học sinh của năm học hiện tại
async function loadStudents() {
    if (!currentAcademicYear) {
        allStudents = [];
        renderStudents();
        return;
    }

    const { data, error } = await supabaseClient
        .from("student_enrollments")
        .select(`
            id,
            student_id,
            class_id,
            academic_year,
            exam_number
        `)
        .eq("academic_year", currentAcademicYear)
        .order("exam_number", { ascending: true });

    if (error) {
        console.error("Lỗi tải danh sách học sinh:", error);
        alert("Không thể tải danh sách học sinh.");
        return;
    }

    const studentIds = data.map(item => item.student_id);

    if (studentIds.length === 0) {
        allStudents = [];
        renderStudents();
        return;
    }

    const { data: students, error: studentError } = await supabaseClient
        .from("students")
        .select("id, student_code, full_name, date_of_birth, gender, status")
        .in("id", studentIds);

    if (studentError) {
        console.error("Lỗi tải thông tin học sinh:", studentError);
        alert("Không thể tải thông tin học sinh.");
        return;
    }

    allStudents = data.map(enrollment => {
        const student = students.find(
            item => item.id === enrollment.student_id
        );

        const classInfo = allClasses.find(
            item => item.id === enrollment.class_id
        );

        return {
            ...student,
            exam_number: enrollment.exam_number,
            class_id: enrollment.class_id,
            class_name: classInfo?.class_name || "Chưa xác định",
            academic_year: enrollment.academic_year
        };
    }).filter(student => student.id);

    renderStudents();
}
// Hiển thị danh sách học sinh lên bảng
function renderStudents() {
    const studentList = document.getElementById("studentList");
    studentList.replaceChildren();

    if (allStudents.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 8;
        cell.textContent = "Chưa có học sinh trong năm học này.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        studentList.appendChild(row);
        return;
    }

    allStudents.forEach((student, index) => {
        const row = document.createElement("tr");

        const values = [
            index + 1,
            student.exam_number,
            student.full_name,
            student.date_of_birth || "—",
            student.gender === "male" ? "Nam" :
                student.gender === "female" ? "Nữ" :
                student.gender === "other" ? "Khác" : "—",
            student.class_name,
            student.status === "active" ? "Đang học" :
                student.status === "inactive" ? "Tạm nghỉ" :
                student.status === "graduated" ? "Đã tốt nghiệp" :
                student.status === "transferred" ? "Đã chuyển trường" : "—",
            "—"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        studentList.appendChild(row);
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
        await loadStudents();
}

// Đăng xuất
document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
    }
);

// Mở biểu mẫu thêm học sinh
document.getElementById("addStudentButton").addEventListener(
    "click",
    () => {
        document.getElementById("studentForm").reset();
        document.getElementById("studentFormMessage").textContent = "";
        document.getElementById("studentModal").hidden = false;
    }
);

// Đóng biểu mẫu thêm học sinh
// Mở biểu mẫu nhập học sinh từ Excel
document.getElementById("importStudentsButton").addEventListener(
    "click",
    () => {
        document.getElementById("importStudentForm").reset();
        document.getElementById("importStudentMessage").textContent = "";
        document.getElementById("importStudentModal").hidden = false;
    }
);

// Đóng biểu mẫu nhập Excel
document.getElementById("closeImportStudentModal").addEventListener(
    "click",
    () => {
        document.getElementById("importStudentModal").hidden = true;
    }
);

document.getElementById("cancelImportStudentModal").addEventListener(
    "click",
    () => {
        document.getElementById("importStudentModal").hidden = true;
    }
);
document.getElementById("closeStudentModal").addEventListener(
    "click",
    () => {
        document.getElementById("studentModal").hidden = true;
    }
);

document.getElementById("cancelStudentModal").addEventListener(
    "click",
    () => {
        document.getElementById("studentModal").hidden = true;
    }
);
// Lưu học sinh mới
document.getElementById("studentForm").addEventListener(
    "submit",
    async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("studentFullName").value.trim();
        const dateOfBirth = document.getElementById("studentDob").value || null;
        const gender = document.getElementById("studentGender").value;
        const classId = document.getElementById("studentClass").value;

        const message = document.getElementById("studentFormMessage");
        const saveButton = document.getElementById("saveStudentButton");

        message.textContent = "";

        const selectedClass = allClasses.find(
            item => item.id === classId
        );

        if (!selectedClass) {
            message.textContent = "Vui lòng chọn lớp hợp lệ.";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Đang lưu...";

        try {
            const { data, error } = await supabaseClient.rpc(
                "create_student_and_enroll",
                {
                    p_full_name: fullName,
                    p_class_id: classId,
                    p_academic_year: selectedClass.academic_year,
                    p_date_of_birth: dateOfBirth,
                    p_gender: gender
                }
            );

            if (error) {
                console.error("Lỗi lưu học sinh:", error);
                message.textContent = "Không thể lưu học sinh: " + error.message;
                return;
            }

            const newStudent = Array.isArray(data) ? data[0] : data;

            message.textContent =
                "Đã thêm học sinh thành công! SBD: " +
                newStudent.exam_number;

            document.getElementById("studentForm").reset();

            await loadStudents();

            setTimeout(() => {
                document.getElementById("studentModal").hidden = true;
                message.textContent = "";
            }, 1200);

        } catch (error) {
            console.error("Lỗi hệ thống:", error);
            message.textContent = "Đã xảy ra lỗi khi lưu học sinh.";
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Lưu học sinh";
        }
    }
);
// Khởi chạy
initManageStudents();
