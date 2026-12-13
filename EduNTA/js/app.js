// ==========================================
// 1. KẾT NỐI SUPABASE
// ==========================================

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

// Điền Publishable Key đang sử dụng trong dự án.
const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ==========================================
// 2. HIỆN / ẨN MẬT KHẨU
// ==========================================

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", function () {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    togglePassword.textContent = isPassword ? "Ẩn" : "Hiện";
});


// ==========================================
// 3. XỬ LÝ ĐĂNG NHẬP
// ==========================================

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    const username = document.getElementById("username").value.trim();
    const password = passwordInput.value;

    // Xác định email đăng nhập
let email;

if (username.includes("@")) {
    email = username.toLowerCase();
} else {
    // Tra cứu số báo danh
    const { data: enrollment, error: enrollmentError } =
        await supabaseClient
            .from("student_enrollments")
            .select("student_id")
            .eq("exam_number", username)
            .eq("academic_year", "2026-2027")
            .maybeSingle();

    if (enrollmentError) {
        throw new Error("Không thể tra cứu thông tin học sinh.");
    }

    if (!enrollment) {
        throw new Error("Không tìm thấy học sinh với số báo danh này.");
    }

    // Lấy mã hồ sơ và tài khoản Auth
    const { data: student, error: studentError } =
        await supabaseClient
            .from("students")
            .select("student_code, auth_user_id")
            .eq("id", enrollment.student_id)
            .maybeSingle();

    if (studentError || !student || !student.auth_user_id) {
        throw new Error("Tài khoản học sinh chưa được thiết lập.");
    }

    email =
        `${student.student_code.toLowerCase()}@students.noitruanphongso.id.vn`;
        console.log("Email đăng nhập:", email);
}

    submitButton.disabled = true;
    submitButton.textContent = "ĐANG ĐĂNG NHẬP...";
    loginMessage.textContent = "";

    try {

        // Đăng nhập Supabase Auth.
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            throw error;
        }

        // Lấy thông tin hồ sơ.
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("full_name, role, is_active, must_change_password")
                .eq("id", data.user.id)
                .single();

        if (profileError || !profile) {
            await supabaseClient.auth.signOut();
            throw new Error("Không tìm thấy hồ sơ tài khoản.");
        }

        // Kiểm tra trạng thái tài khoản.
        if (!profile.is_active) {
            await supabaseClient.auth.signOut();
            throw new Error("Tài khoản đã bị khóa.");
        }

        // Kiểm tra vai trò.
        if (
            !["admin", "teacher", "student"].includes(profile.role)
        ) {
            await supabaseClient.auth.signOut();
            throw new Error("Vai trò tài khoản không hợp lệ.");
        }

        // Học sinh: chuyển đến trang EduNTA.
        // Nếu phải đổi mật khẩu, modal sẽ tự xuất hiện tại đây.
        if (profile.role === "student") {
            window.location.href = "student-dashboard.html";
            return;
        }

        // Tài khoản admin và teacher thuộc hệ thống NTAnphongso.
        loginMessage.textContent =
            "Vui lòng đăng nhập tài khoản này tại hệ thống quản trị NTAnphongso.";

        await supabaseClient.auth.signOut();

    } catch (error) {

        loginMessage.textContent =
            error.message || "Đăng nhập không thành công.";

        loginMessage.style.color = "#c0392b";

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "ĐĂNG NHẬP";

    }
});