// ==========================================
// 1. KẾT NỐI SUPABASE
// ==========================================

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
const SUPABASE_KEY = "DÁN_PUBLISHABLE_KEY_CỦA_BẠN_VÀO_ĐÂY";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ==========================================
// 2. KIỂM TRA PHIÊN ĐĂNG NHẬP
// ==========================================

let currentUser = null;
let currentRole = null;

async function checkSession() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.href = "index.html";
        return false;
    }

    currentUser = data.user;

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("role, is_active, must_change_password")
            .eq("id", currentUser.id)
            .single();

    if (profileError || !profile || !profile.is_active) {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return false;
    }

    currentRole = profile.role;

    if (!profile.must_change_password) {
        redirectByRole();
        return false;
    }

    return true;
}


// ==========================================
// 3. ĐIỀU HƯỚNG THEO VAI TRÒ
// ==========================================

function redirectByRole() {
    if (currentRole === "student") {
        window.location.href = "student-dashboard.html";
    } else {
        window.location.href = "index.html";
    }
}


// ==========================================
// 4. XỬ LÝ ĐỔI MẬT KHẨU
// ==========================================

const changePasswordForm =
    document.getElementById("changePasswordForm");

const message =
    document.getElementById("changePasswordMessage");

changePasswordForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    const button = changePasswordForm.querySelector(
        'button[type="submit"]'
    );

    message.textContent = "";

    if (newPassword.length < 8) {
        message.textContent = "Mật khẩu phải có ít nhất 8 ký tự.";
        message.style.color = "#c0392b";
        return;
    }

    if (newPassword !== confirmPassword) {
        message.textContent = "Hai mật khẩu không khớp.";
        message.style.color = "#c0392b";
        return;
    }

    button.disabled = true;
    button.textContent = "ĐANG CẬP NHẬT...";

    try {
        // Cập nhật mật khẩu trong Supabase Auth.
        const { error: passwordError } =
            await supabaseClient.auth.updateUser({
                password: newPassword
            });

        if (passwordError) {
            throw passwordError;
        }

        // Đánh dấu tài khoản đã đổi mật khẩu.
        const { error: profileError } =
            await supabaseClient
                .from("profiles")
                .update({
                    must_change_password: false
                })
                .eq("id", currentUser.id);

        if (profileError) {
            throw profileError;
        }

        message.textContent =
            "Đổi mật khẩu thành công! Đang chuyển trang...";

        message.style.color = "#218838";

        setTimeout(() => {
            redirectByRole();
        }, 1500);

    } catch (error) {
        message.textContent =
            error.message || "Không thể đổi mật khẩu.";

        message.style.color = "#c0392b";

        button.disabled = false;
        button.textContent = "XÁC NHẬN ĐỔI MẬT KHẨU";
    }
});


// ==========================================
// 5. KHỞI ĐỘNG
// ==========================================

checkSession();