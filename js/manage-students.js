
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
let excelImportRows = [];
let selectedStudentForEdit = null;
let selectedStudentForTransfer = null;
// Chuyển ngày sinh từ Excel sang định dạng YYYY-MM-DD

function normalizeExcelDate(value) {
    if (!value) return null;

    if (value instanceof Date && !isNaN(value)) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, "0");
        const day = String(value.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    const text = String(value).trim();

    // Định dạng ngày/tháng/năm: 12/5/2008 hoặc 12/5/08
    const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);

    if (match) {
        const day = Number(match[1]);
        const month = Number(match[2]);
        let year = Number(match[3]);

        // Quy ước năm 2 chữ số:
        // 00–29 tương ứng 2000–2029
        // 30–99 tương ứng 1930–1999
        if (match[3].length === 2) {
            year += year <= 29 ? 2000 : 1900;
        }

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    // Định dạng YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        const [year, month, day] = text.split("-").map(Number);
        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day
        ) {
            return text;
        }
    }

    return null;
}
// Chuyển ngày sinh nhập thủ công DD/MM/YYYY sang YYYY-MM-DD
function normalizeManualDate(value) {
    if (!value || !value.trim()) return null;

    const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

    if (!match) return null;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
// Hiển thị ngày sinh theo định dạng DD/MM/YYYY
function formatStudentDate(value) {
    if (!value) return "—";

    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!match) return value;

    return `${match[3]}/${match[2]}/${match[1]}`;
}
// Chuẩn hóa giới tính từ Excel
function normalizeExcelGender(value) {
    const gender = String(value || "").trim().toLowerCase();

    if (gender === "nam") return "male";
    if (gender === "nữ" || gender === "nu") return "female";
    if (gender === "khác" || gender === "khac") return "other";

    return null;
}
// Chuẩn hóa tên cột Excel
function normalizeExcelHeader(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/\s+/g, " ");
}
// Chuẩn hóa họ tên để kiểm tra học sinh trùng
function normalizeStudentName(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/\s+/g, " ");
}
// Hiển thị danh sách học sinh xem trước từ Excel
function renderExcelPreview() {
    const preview = document.getElementById("excelPreview");
    const previewList = document.getElementById("excelPreviewList");
    const previewSummary = document.getElementById("excelPreviewSummary");

    previewList.replaceChildren();

    const validRows = excelImportRows.filter(row => row.errors.length === 0);
    const invalidRows = excelImportRows.filter(row => row.errors.length > 0);

    previewSummary.textContent =
        `Tổng số: ${excelImportRows.length} học sinh | ` +
        `Hợp lệ: ${validRows.length} | ` +
        `Có lỗi: ${invalidRows.length}`;

    excelImportRows.forEach(item => {
        const row = document.createElement("tr");

        const values = [
            item.rowNumber,
            item.fullName || "—",
            item.dateOfBirth || "—",
            item.genderLabel || "—",
            item.className || item.classCode || "—",
            item.errors.length === 0
                ? "Hợp lệ"
                : item.errors.join("; ")
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 5 && item.errors.length > 0) {
                cell.style.color = "#c0392b";
            }

            row.appendChild(cell);
        });

        previewList.appendChild(row);
    });

    preview.style.display = "block";

    document.getElementById("confirmImportStudentsButton").disabled =
        excelImportRows.length === 0 || invalidRows.length > 0;
}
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
    .select("id, student_code, full_name, date_of_birth, gender, status, auth_user_id")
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
    enrollment_id: enrollment.id,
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
            formatStudentDate(student.date_of_birth),
            student.gender === "male" ? "Nam" :
                student.gender === "female" ? "Nữ" :
                student.gender === "other" ? "Khác" : "—",
            student.class_name,
            student.status === "active" ? "Đang học" :
                student.status === "inactive" ? "Tạm nghỉ" :
                student.status === "graduated" ? "Đã tốt nghiệp" :
                            student.status === "transferred" ? "Đã chuyển trường" : "—",
            ""
        ];

        
        values.forEach((value, index) => {
            const cell = document.createElement("td");

            cell.textContent = value;

            // Cột cuối dành cho các thao tác
if (index === 7) {
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Chỉnh sửa";
    editButton.className = "student-action-edit";
    editButton.dataset.studentId = student.id;

    const transferButton = document.createElement("button");
    transferButton.type = "button";
    transferButton.textContent = "Chuyển lớp";
    transferButton.className = "student-action-transfer";
    transferButton.dataset.studentId = student.id;

    const accountButton = document.createElement("button");
    accountButton.type = "button";
    accountButton.dataset.studentId = student.id;

    if (student.auth_user_id) {
    accountButton.textContent = "Cấp lại mật khẩu";
    accountButton.className = "student-action-reset-password";
} else {
    accountButton.textContent = "Tạo tài khoản";
    accountButton.className = "student-action-account";
}

    cell.appendChild(editButton);
    cell.appendChild(transferButton);
    cell.appendChild(accountButton);
}

            row.appendChild(cell);
        });

        studentList.appendChild(row);

    });
}

// Mở cửa sổ chỉnh sửa hồ sơ học sinh
function openEditStudentModal(studentId) {
    const student = allStudents.find(
        item => item.id === studentId
    );

    if (!student) {
        alert("Không tìm thấy thông tin học sinh.");
        return;
    }

    selectedStudentForEdit = student;

    document.getElementById("editStudentFullName").value =
        student.full_name || "";

    document.getElementById("editStudentDob").value =
        student.date_of_birth || "";

    document.getElementById("editStudentGender").value =
        student.gender || "";

    document.getElementById("editStudentStatus").value =
        student.status || "active";

    document.getElementById("editStudentMessage").textContent = "";

    document.getElementById("editStudentModal").hidden = false;
}


// Xử lý nút Chỉnh sửa trong bảng học sinh
document.getElementById("studentList").addEventListener(
    "click",
    (event) => {
        const button = event.target.closest(".student-action-edit");

        if (!button) return;

        openEditStudentModal(button.dataset.studentId);
    }
);
document.getElementById("studentList").addEventListener("click", (event) => {
    const button = event.target.closest(".student-action-transfer");
    if (!button) return;

    openTransferStudentModal(button.dataset.studentId);
});
// =========================================
// MODAL THÔNG TIN TÀI KHOẢN HỌC SINH
// =========================================

let currentAccountPassword = "";

function showStudentAccountModal(data) {
    document.getElementById("accountStudentName").textContent =
        data.student.full_name || "—";

    document.getElementById("accountStudentCode").textContent =
        data.student.student_code || "—";

    document.getElementById("accountUsername").textContent =
        data.account.username || "—";

    document.getElementById("accountEmail").textContent =
        data.account.email || "—";

    currentAccountPassword =
        data.account.temporary_password || "";

    document.getElementById("accountPassword").textContent =
        "••••••••••";

    document.getElementById("toggleAccountPassword").textContent =
        "Hiện";

    document.getElementById("accountModalMessage").textContent = "";

    document.getElementById("studentAccountModal").hidden = false;
}

// Hiện hoặc ẩn mật khẩu
document.getElementById("toggleAccountPassword").addEventListener(
    "click",
    () => {
        const password = document.getElementById("accountPassword");
        const button = document.getElementById("toggleAccountPassword");

        if (button.textContent === "Hiện") {
            password.textContent = currentAccountPassword;
            button.textContent = "Ẩn";
        } else {
            password.textContent = "••••••••••";
            button.textContent = "Hiện";
        }
    }
);

// Sao chép từng thông tin
document.querySelectorAll(".account-copy-button").forEach(button => {
    button.addEventListener("click", async () => {
        const element = document.getElementById(button.dataset.copy);
        const value = button.dataset.copy === "accountPassword"
            ? currentAccountPassword
            : element.textContent;

        try {
            await navigator.clipboard.writeText(value);

            document.getElementById("accountModalMessage").textContent =
                "Đã sao chép thông tin thành công!";

        } catch (error) {
            document.getElementById("accountModalMessage").textContent =
                "Không thể sao chép. Vui lòng thử lại.";
        }
    });
});

// Sao chép toàn bộ thông tin tài khoản
document.getElementById("copyAllAccountInfo").addEventListener(
    "click",
    async () => {
        const information =
            "THÔNG TIN TÀI KHOẢN HỌC SINH\n\n" +
            "Học sinh: " +
            document.getElementById("accountStudentName").textContent + "\n" +
            "Mã học sinh: " +
            document.getElementById("accountStudentCode").textContent + "\n" +
            "Tên đăng nhập: " +
            document.getElementById("accountUsername").textContent + "\n" +
            "Email: " +
            document.getElementById("accountEmail").textContent + "\n" +
            "Mật khẩu tạm: " + currentAccountPassword + "\n\n" +
            "Học sinh phải đổi mật khẩu khi đăng nhập lần đầu.";

        try {
            await navigator.clipboard.writeText(information);

            document.getElementById("accountModalMessage").textContent =
                "Đã sao chép toàn bộ thông tin tài khoản!";

        } catch (error) {
            document.getElementById("accountModalMessage").textContent =
                "Không thể sao chép thông tin.";
        }
    }
);

// Đóng modal
document.getElementById("closeStudentAccountModal").addEventListener(
    "click",
    () => {
        document.getElementById("studentAccountModal").hidden = true;
        currentAccountPassword = "";
    }
);
// Xử lý tạo tài khoản học sinh
document.getElementById("studentList").addEventListener(
    "click",
    async (event) => {
        const button = event.target.closest(".student-action-account");

        if (!button) return;

        const studentId = button.dataset.studentId;

        const student = allStudents.find(
            item => item.id === studentId
        );

        if (!student) {
            alert("Không tìm thấy thông tin học sinh.");
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn tạo tài khoản cho học sinh ${student.full_name}?\n\n` +
            `Tên đăng nhập: ${student.student_code}`
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Đang tạo...";

        try {
            const { data, error } = await supabaseClient.functions.invoke(
                "manage-students",
                {
                    body: {
                        action: "create_account",
                        student_id: studentId
                    }
                }
            );

            if (error) {
                console.error("Lỗi gọi Edge Function:", error);
                alert("Không thể tạo tài khoản: " + error.message);
                return;
            }

            if (!data || !data.success) {
                alert(
                    data?.message ||
                    "Không thể tạo tài khoản học sinh."
                );
                return;
            }

            await loadStudents();

            showStudentAccountModal(data);

        } catch (error) {
            console.error("Lỗi tạo tài khoản:", error);
            alert("Đã xảy ra lỗi khi tạo tài khoản.");
        } finally {
            button.disabled = false;
            button.textContent = "Tạo tài khoản";
        }
    }
);
// Xử lý cấp lại mật khẩu học sinh
document.getElementById("studentList").addEventListener(
    "click",
    async (event) => {
        const button = event.target.closest(
            ".student-action-reset-password"
        );

        if (!button) return;

        const studentId = button.dataset.studentId;

        const student = allStudents.find(
            item => item.id === studentId
        );

        if (!student) {
            alert("Không tìm thấy thông tin học sinh.");
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn cấp lại mật khẩu cho học sinh ${student.full_name}?\n\n` +
            `Mã học sinh: ${student.student_code}\n\n` +
            `Mật khẩu hiện tại sẽ bị thay thế và học sinh phải đổi mật khẩu khi đăng nhập lại.`
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Đang cấp lại...";

        try {
            const { data, error } =
                await supabaseClient.functions.invoke(
                    "manage-students",
                    {
                        body: {
                            action: "reset_student_password",
                            student_id: studentId
                        }
                    }
                );

            if (error) {
                console.error("Lỗi cấp lại mật khẩu:", error);
                alert("Không thể cấp lại mật khẩu: " + error.message);
                return;
            }

            if (!data || !data.success) {
                alert(
                    data?.message ||
                    "Không thể cấp lại mật khẩu học sinh."
                );
                return;
            }

            showStudentAccountModal({
                student: data.student || student,
                account: {
                    username: data.account.username,
                    email:
                        `${data.account.username.toLowerCase()}@students.noitruanphongso.id.vn`,
                    temporary_password:
                        data.account.temporary_password
                }
            });

        } catch (error) {
            console.error("Lỗi hệ thống:", error);
            alert("Đã xảy ra lỗi khi cấp lại mật khẩu.");
        } finally {
            button.disabled = false;
            button.textContent = "Cấp lại mật khẩu";
        }
    }
);
// Mở biểu mẫu chuyển lớp
function openTransferStudentModal(studentId) {
    const student = allStudents.find(item => item.id === studentId);

    if (!student) {
        alert("Không tìm thấy thông tin học sinh.");
        return;
    }

    selectedStudentForTransfer = student;

    document.getElementById("transferStudentName").value =
        student.full_name || "";

    document.getElementById("transferStudentExamNumber").value =
        student.exam_number || "";

    document.getElementById("transferStudentCurrentClass").value =
        student.class_name || "";

    const classSelect = document.getElementById("transferStudentNewClass");

    classSelect.innerHTML = `
        <option value="">-- Chọn lớp mới --</option>
    `;

    const availableClasses = allClasses.filter(classItem =>
        classItem.academic_year === currentAcademicYear &&
        classItem.id !== student.class_id
    );

    availableClasses.forEach(classItem => {
        const option = document.createElement("option");
        option.value = classItem.id;
        option.textContent = classItem.class_name;
        classSelect.appendChild(option);
    });

    document.getElementById("transferStudentMessage").textContent = "";

    document.getElementById("transferStudentModal").hidden = false;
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


// Đóng cửa sổ chỉnh sửa hồ sơ học sinh
function closeEditStudentModal() {
    document.getElementById("editStudentModal").hidden = true;
    document.getElementById("editStudentForm").reset();
    document.getElementById("editStudentMessage").textContent = "";
    selectedStudentForEdit = null;
}

// Nút X đóng cửa sổ chỉnh sửa
document.getElementById("closeEditStudentModal").addEventListener(
    "click",
    closeEditStudentModal
);

// Nút Hủy chỉnh sửa
document.getElementById("cancelEditStudentModal").addEventListener(
    "click",
    closeEditStudentModal
);
// Đóng biểu mẫu chuyển lớp
function closeTransferStudentModal() {
    document.getElementById("transferStudentModal").hidden = true;
    document.getElementById("transferStudentForm").reset();
    document.getElementById("transferStudentMessage").textContent = "";
    selectedStudentForTransfer = null;
}

document.getElementById("closeTransferStudentModal").addEventListener(
    "click",
    closeTransferStudentModal
);

document.getElementById("cancelTransferStudentModal").addEventListener(
    "click",
    closeTransferStudentModal
);

// Xác nhận chuyển lớp học sinh
document.getElementById("transferStudentForm").addEventListener(
    "submit",
    async (event) => {
        event.preventDefault();

        if (!selectedStudentForTransfer) {
            alert("Không xác định được học sinh cần chuyển lớp.");
            return;
        }

        const student = selectedStudentForTransfer;

        const newClassId =
            document.getElementById("transferStudentNewClass").value;

        const message =
            document.getElementById("transferStudentMessage");

        const confirmButton =
            document.getElementById("confirmTransferStudentButton");

        message.textContent = "";

        const newClass = allClasses.find(
            item => item.id === newClassId
        );

        if (!newClass || newClass.academic_year !== currentAcademicYear) {
            message.textContent = "Vui lòng chọn lớp mới hợp lệ.";
            return;
        }

        if (newClass.id === student.class_id) {
            message.textContent = "Học sinh đang thuộc lớp này.";
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn chuyển học sinh ${student.full_name} ` +
            `từ lớp ${student.class_name} sang lớp ${newClass.class_name}?`
        );

        if (!confirmed) return;

        confirmButton.disabled = true;
        confirmButton.textContent = "Đang chuyển lớp...";

        try {
            const { error } = await supabaseClient.rpc(
                "transfer_student_class",
                {
                    p_student_id: student.id,
                    p_new_class_id: newClassId,
                    p_academic_year: currentAcademicYear
                }
            );

            if (error) {
                console.error("Lỗi chuyển lớp:", error);
                message.textContent =
                    "Không thể chuyển lớp: " + error.message;
                return;
            }

            message.textContent =
                `Đã chuyển ${student.full_name} sang lớp ${newClass.class_name} thành công! Số báo danh được giữ nguyên.`;

            await loadStudents();

            setTimeout(() => {
                closeTransferStudentModal();
            }, 1500);

        } catch (error) {
            console.error("Lỗi hệ thống khi chuyển lớp:", error);
            message.textContent = "Đã xảy ra lỗi khi chuyển lớp.";
        } finally {
            confirmButton.disabled = false;
            confirmButton.textContent = "Xác nhận chuyển lớp";
        }
    }
);

// Lưu thay đổi hồ sơ học sinh
document.getElementById("editStudentForm").addEventListener(
    "submit",
    async (event) => {
        event.preventDefault();

        if (!selectedStudentForEdit) {
            alert("Không xác định được học sinh cần chỉnh sửa.");
            return;
        }

        const studentId = selectedStudentForEdit.id;

        const fullName = document
            .getElementById("editStudentFullName")
            .value.trim();

        const dateOfBirth =
            document.getElementById("editStudentDob").value || null;

        const gender =
            document.getElementById("editStudentGender").value;

        const status =
            document.getElementById("editStudentStatus").value;

        const message =
            document.getElementById("editStudentMessage");

        const saveButton =
            document.getElementById("updateStudentButton");

        message.textContent = "";

        if (!fullName || fullName.length > 150) {
            message.textContent = "Họ tên không hợp lệ.";
            return;
        }

        if (!["male", "female", "other"].includes(gender)) {
            message.textContent = "Vui lòng chọn giới tính hợp lệ.";
            return;
        }

        if (!["active", "inactive", "graduated", "transferred"].includes(status)) {
            message.textContent = "Trạng thái không hợp lệ.";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Đang lưu...";

        try {
            const { error } = await supabaseClient
                .from("students")
                .update({
                    full_name: fullName,
                    date_of_birth: dateOfBirth,
                    gender: gender,
                    status: status
                })
                .eq("id", studentId);

            if (error) {
                console.error("Lỗi cập nhật hồ sơ:", error);
                message.textContent =
                    "Không thể cập nhật: " + error.message;
                return;
            }

            message.textContent = "Cập nhật hồ sơ thành công!";

            await loadStudents();

            setTimeout(() => {
                closeEditStudentModal();
            }, 1000);

        } catch (error) {
            console.error("Lỗi hệ thống:", error);
            message.textContent = "Đã xảy ra lỗi khi cập nhật hồ sơ.";
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Lưu thay đổi";
        }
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
        const dateInput = document.getElementById("studentDob").value;
        const dateOfBirth = normalizeManualDate(dateInput);
        if (dateInput && !dateOfBirth) {
        document.getElementById("studentFormMessage").textContent =
        "Ngày sinh không hợp lệ. Vui lòng nhập theo định dạng DD/MM/YYYY (VD: 01/12/2008).";
        return;
        }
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
// Đọc và kiểm tra dữ liệu từ file Excel
document.getElementById("studentExcelFile").addEventListener(
    "change",
    async (event) => {
        const file = event.target.files[0];
        const message = document.getElementById("importStudentMessage");
        const confirmButton = document.getElementById("confirmImportStudentsButton");

        excelImportRows = [];
        message.textContent = "";
        confirmButton.disabled = true;

        document.getElementById("excelPreview").style.display = "none";

        if (!file) return;

        try {
            const arrayBuffer = await file.arrayBuffer();

            const workbook = XLSX.read(arrayBuffer, {
                type: "array",
                cellDates: true
            });

            const sheet = workbook.Sheets["Danh sách học sinh"];
            console.log("Giá trị gốc ô C2:", sheet["C2"]);

            if (!sheet) {
                message.textContent =
                    'Không tìm thấy trang tính "Danh sách học sinh".';
                return;
            }

            const rows = XLSX.utils.sheet_to_json(sheet, {
                header: 1,
                defval: "",
                raw: true
            });

            if (rows.length < 2) {
                message.textContent = "File Excel chưa có dữ liệu học sinh.";
                return;
            }

            const headers = rows[0].map(normalizeExcelHeader);

            const nameIndex = headers.indexOf("ho va ten");
            const dobIndex = headers.indexOf("ngay sinh");
            const genderIndex = headers.indexOf("gioi tinh");
            const classIndex = headers.indexOf("lop");

            if (
                nameIndex === -1 ||
                dobIndex === -1 ||
                genderIndex === -1 ||
                classIndex === -1
            ) {
                message.textContent =
                    "Thiếu cột bắt buộc. Vui lòng sử dụng đúng mẫu Excel.";
                return;
            }

            const importedStudentKeys = new Set();
            rows.slice(1).forEach((row, index) => {
                if (row.every(value => String(value).trim() === "")) {
                    return;
                }

                const fullName = String(row[nameIndex] || "").trim();
                const dateValue = row[dobIndex];
                console.log("Kiểm tra dữ liệu Excel:", {
    fullName,
    dateValue,
    dateType: typeof dateValue
});
                const genderValue = row[genderIndex];
                const classCode = String(row[classIndex] || "")
                    .trim()
                    .toUpperCase();

                const dateOfBirth = normalizeExcelDate(dateValue);
                const gender = normalizeExcelGender(genderValue);

                const genderLabel = gender === "male" ? "Nam" :
                    gender === "female" ? "Nữ" :
                    gender === "other" ? "Khác" : "";

                const selectedClass = allClasses.find(item =>
                    item.academic_year === currentAcademicYear &&
                    (
                        item.class_code.toUpperCase() === classCode ||
                        item.class_name.trim().toLowerCase() === classCode.toLowerCase()
                    )
                );

                const errors = [];
// Kiểm tra học sinh trùng trong cùng file Excel
if (fullName && selectedClass) {
    const studentKey = [
        normalizeStudentName(fullName),
        dateOfBirth || "",
        selectedClass.id
    ].join("|");

    if (importedStudentKeys.has(studentKey)) {
        errors.push("Học sinh bị trùng trong file Excel");
    } else {
        importedStudentKeys.add(studentKey);
    }
}
// Kiểm tra học sinh đã tồn tại trong hệ thống
if (fullName && selectedClass) {
    const existingStudent = allStudents.find(student =>
        normalizeStudentName(student.full_name) === normalizeStudentName(fullName) &&
        student.class_id === selectedClass.id &&
        student.date_of_birth === dateOfBirth
    );

    if (existingStudent) {
        errors.push(
            `Học sinh đã tồn tại trong lớp này (SBD: ${existingStudent.exam_number})`
        );
    }
}

                if (!fullName) {
                    errors.push("Thiếu họ và tên");
                }

                if (fullName.length > 150) {
                    errors.push("Họ tên quá dài");
                }

                if (dateValue && !dateOfBirth) {
                    errors.push("Ngày sinh không hợp lệ");
                }

                if (!gender) {
                    errors.push("Giới tính không hợp lệ");
                }

                if (!classCode) {
                    errors.push("Thiếu lớp");
                } else if (!selectedClass) {
                    errors.push("Không tìm thấy lớp trong năm học hiện tại");
                }

                excelImportRows.push({
                    rowNumber: index + 2,
                    fullName,
                    dateOfBirth,
                    gender,
                    genderLabel,
                    classCode,
                    classId: selectedClass?.id || null,
                    className: selectedClass?.class_name || "",
                    errors
                });
            });

            if (excelImportRows.length === 0) {
                message.textContent = "Không tìm thấy học sinh trong file Excel.";
                return;
            }

            renderExcelPreview();

            message.textContent =
                "Đã đọc file Excel. Vui lòng kiểm tra danh sách bên dưới.";

        } catch (error) {
            console.error("Lỗi đọc file Excel:", error);
            message.textContent =
                "Không thể đọc file Excel. Vui lòng kiểm tra lại tệp.";
        }
    }
);

// Xác nhận nhập hàng loạt học sinh từ Excel
document.getElementById("importStudentForm").addEventListener(
    "submit",
    async (event) => {
        event.preventDefault();

        const message = document.getElementById("importStudentMessage");
        const confirmButton = document.getElementById("confirmImportStudentsButton");

        message.textContent = "";

        // Kiểm tra danh sách trước khi gửi
        if (excelImportRows.length === 0) {
            message.textContent = "Vui lòng chọn file Excel trước.";
            return;
        }

        const invalidRows = excelImportRows.filter(
            item => item.errors.length > 0
        );

        if (invalidRows.length > 0) {
            message.textContent =
                "Danh sách còn dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại.";
            return;
        }

        if (!currentAcademicYear) {
            message.textContent = "Không xác định được năm học hiện tại.";
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn nhập ${excelImportRows.length} học sinh vào năm học ${currentAcademicYear}?`
        );

        if (!confirmed) return;

        confirmButton.disabled = true;
        confirmButton.textContent = "Đang nhập dữ liệu...";

        try {
            const students = excelImportRows.map(item => ({
                full_name: item.fullName,
                class_id: item.classId,
                date_of_birth: item.dateOfBirth,
                gender: item.gender
            }));
            console.log("Dữ liệu chuẩn bị gửi lên Supabase:", students);

            const { data, error } = await supabaseClient.rpc(
                "import_students_bulk",
                {
                    p_students: students,
                    p_academic_year: currentAcademicYear
                }
            );

            if (error) {
                console.error("Lỗi nhập hàng loạt:", error);
                message.textContent =
                    "Không thể nhập danh sách: " + error.message;
                return;
            }

            const importedCount = Array.isArray(data) ? data.length : 0;

            message.textContent =
                `Nhập thành công ${importedCount} học sinh!`;

            console.table(data);

            excelImportRows = [];

            await loadStudents();

            setTimeout(() => {
                document.getElementById("importStudentModal").hidden = true;
                message.textContent = "";
            }, 1800);

        } catch (error) {
            console.error("Lỗi hệ thống khi nhập Excel:", error);
            message.textContent =
                "Đã xảy ra lỗi hệ thống. Vui lòng thử lại.";
        } finally {
            confirmButton.disabled = false;
            confirmButton.textContent = "Xác nhận nhập danh sách";
        }
    }
);

// Khởi chạy
initManageStudents();
