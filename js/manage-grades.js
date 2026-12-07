
// ==========================================
// 1. KẾT NỐI SUPABASE
// ==========================================

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "sb_publishable_8NUqkqo1W1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let currentUser = null;
let currentRole = null;


// ==========================================
// 2. CÁC PHẦN TỬ GIAO DIỆN
// ==========================================

const classSelect = document.getElementById("classSelect");
const loadGradesButton = document.getElementById("loadGradesButton");
const gradesTableBody = document.getElementById("gradesTableBody");
const gradeMessage = document.getElementById("gradeMessage");


// ==========================================
// 3. HIỂN THỊ THÔNG BÁO
// ==========================================

function showGradeMessage(message, isError = false) {
    gradeMessage.textContent = message;
    gradeMessage.style.color = isError ? "#c0392b" : "#247a45";
}


// ==========================================
// 4. KIỂM TRA ĐĂNG NHẬP VÀ QUYỀN
// ==========================================

async function checkGradeAccess() {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        window.location.href = "index.html";
        return false;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("full_name, role, is_active")
            .eq("id", user.id)
            .single();

    if (
        profileError ||
        !profile ||
        !["admin", "teacher"].includes(profile.role) ||
        profile.is_active === false
    ) {
        alert("Tài khoản không có quyền truy cập quản lý điểm.");

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";
        return false;
    }

    currentUser = user;
    currentRole = profile.role;

    document.getElementById("currentUserName").textContent =
        profile.full_name || "Người dùng";

    return true;
}


// ==========================================
// 5. TẢI DANH SÁCH LỚP
// ==========================================

async function loadClasses() {

    classSelect.innerHTML = "";

    const loadingOption = document.createElement("option");
    loadingOption.value = "";
    loadingOption.textContent = "Đang tải danh sách lớp...";
    classSelect.appendChild(loadingOption);

    const { data: classes, error } =
        await supabaseClient
            .from("school_classes")
            .select("id, class_name, academic_year")
            .eq("is_active", true)
            .order("class_name");

    if (error) {
        showGradeMessage(
            "Không thể tải danh sách lớp: " + error.message,
            true
        );
        return;
    }

    classSelect.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "-- Chọn lớp học --";
    classSelect.appendChild(defaultOption);

    classes.forEach(classItem => {

        const option = document.createElement("option");

        option.value = classItem.id;
        option.textContent =
            `${classItem.class_name} (${classItem.academic_year})`;

        classSelect.appendChild(option);
    });

    if (classes.length === 0) {
        showGradeMessage("Hiện chưa có lớp học đang hoạt động.");
    }
}


// ==========================================
// 6. TẠO Ô NHẬP ĐIỂM
// ==========================================

function createScoreInput(value, studentId, subject) {

    const input = document.createElement("input");

    input.type = "number";
    input.min = "0";
    input.max = "10";
    input.step = "0.01";

    input.value = value ?? "";

    input.dataset.studentId = studentId;
    input.dataset.subject = subject;

    input.style.width = "75px";

    return input;
}


// ==========================================
// 7. TẢI DANH SÁCH HỌC SINH VÀ ĐIỂM
// ==========================================

async function loadGrades() {

    const classId = classSelect.value;

    if (!classId) {
        showGradeMessage("Vui lòng chọn lớp học.", true);
        return;
    }

    gradesTableBody.innerHTML = "";

    showGradeMessage("Đang tải danh sách học sinh...");

    loadGradesButton.disabled = true;

    try {

        // Lấy danh sách học sinh trong lớp
        const { data: students, error: studentError } =
            await supabaseClient
                .from("students")
                .select("id, full_name, date_of_birth")
                .eq("class_id", classId)
                .order("full_name");

        if (studentError) {
            throw studentError;
        }

        if (!students || students.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.textContent = "Lớp này chưa có học sinh.";

            row.appendChild(cell);
            gradesTableBody.appendChild(row);

            showGradeMessage("Không có học sinh trong lớp.");
            return;
        }

        const studentIds = students.map(student => student.id);

        // Lấy điểm hiện có
        const { data: grades, error: gradeError } =
            await supabaseClient
                .from("student_grades")
                .select(
                    "student_id, math_score, literature_score, english_score"
                )
                .in("student_id", studentIds);

        if (gradeError) {
            throw gradeError;
        }

        const gradeMap = new Map(
            grades.map(grade => [grade.student_id, grade])
        );

        // Hiển thị bảng điểm
        students.forEach((student, index) => {

            const grade = gradeMap.get(student.id) || {};

            const row = document.createElement("tr");

            const numberCell = document.createElement("td");
            numberCell.textContent = index + 1;

            const nameCell = document.createElement("td");
            nameCell.textContent = student.full_name;

            const dobCell = document.createElement("td");

            if (student.date_of_birth) {
                const date = new Date(
                    student.date_of_birth + "T00:00:00"
                );

                dobCell.textContent =
                    date.toLocaleDateString("vi-VN");
            } else {
                dobCell.textContent = "—";
            }

            const mathCell = document.createElement("td");
            mathCell.appendChild(
                createScoreInput(
                    grade.math_score,
                    student.id,
                    "math_score"
                )
            );

            const literatureCell = document.createElement("td");
            literatureCell.appendChild(
                createScoreInput(
                    grade.literature_score,
                    student.id,
                    "literature_score"
                )
            );

            const englishCell = document.createElement("td");
            englishCell.appendChild(
                createScoreInput(
                    grade.english_score,
                    student.id,
                    "english_score"
                )
            );

            const actionCell = document.createElement("td");

            const saveButton = document.createElement("button");

            saveButton.type = "button";
            saveButton.textContent = "Lưu điểm";

            saveButton.addEventListener("click", function () {
                saveStudentGrades(student.id, row, saveButton);
            });

            actionCell.appendChild(saveButton);

            row.append(
                numberCell,
                nameCell,
                dobCell,
                mathCell,
                literatureCell,
                englishCell,
                actionCell
            );

            gradesTableBody.appendChild(row);
        });

        showGradeMessage(
            `Đã tải ${students.length} học sinh thành công.`
        );

    } catch (error) {

        console.error("Lỗi tải bảng điểm:", error);

        showGradeMessage(
            "Không thể tải bảng điểm: " + error.message,
            true
        );

    } finally {

        loadGradesButton.disabled = false;

    }
}


// ==========================================
// 8. LƯU ĐIỂM HỌC SINH
// ==========================================

async function saveStudentGrades(studentId, row, saveButton) {

    const inputs = row.querySelectorAll("input[data-subject]");

    const scores = {};

    for (const input of inputs) {

        const subject = input.dataset.subject;
        const value = input.value.trim();

        if (value === "") {
            scores[subject] = null;
            continue;
        }

        const score = Number(value);

        if (
            !Number.isFinite(score) ||
            score < 0 ||
            score > 10
        ) {
            showGradeMessage(
                "Điểm phải nằm trong khoảng từ 0 đến 10.",
                true
            );

            input.focus();
            return;
        }

        scores[subject] = score;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Đang lưu...";

    try {

        const { error } = await supabaseClient
            .from("student_grades")
            .upsert(
                {
                    student_id: studentId,
                    math_score: scores.math_score,
                    literature_score: scores.literature_score,
                    english_score: scores.english_score
                },
                {
                    onConflict: "student_id"
                }
            );

        if (error) {
            throw error;
        }

        showGradeMessage(
            "Đã lưu điểm thành công. Lịch sử thay đổi đã được ghi nhận."
        );

        saveButton.textContent = "Đã lưu";

    } catch (error) {

        console.error("Lỗi lưu điểm:", error);

        showGradeMessage(
            "Không thể lưu điểm: " + error.message,
            true
        );

        saveButton.textContent = "Lưu điểm";

    } finally {

        saveButton.disabled = false;

    }
}


// ==========================================
// 9. CÁC NÚT ĐIỀU KHIỂN
// ==========================================

loadGradesButton.addEventListener("click", loadGrades);


document.getElementById("logoutButton")
    .addEventListener("click", async function () {

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            alert("Không thể đăng xuất: " + error.message);
            return;
        }

        window.location.href = "index.html";

    });


document.getElementById("backButton")
    .addEventListener("click", function () {

        if (currentRole === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "teacher-dashboard.html";
        }

    });


// ==========================================
// 10. KHỞI ĐỘNG TRANG
// ==========================================

async function initGradePage() {

    const hasAccess = await checkGradeAccess();

    if (!hasAccess) return;

    await loadClasses();

}

initGradePage();
