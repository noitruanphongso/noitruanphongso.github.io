// 1. CHỨC NĂNG ẨN / HIỆN MẬT KHẨU


const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");


togglePassword.addEventListener("click", function () {
    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        togglePassword.textContent = "Ẩn";
    } else {
        passwordInput.type = "password";
        togglePassword.textContent = "Hiện";
    }
});
// KẾT NỐI SUPABASE
const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";


const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";


const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


console.log("Supabase đã được khởi tạo!");
async function testSupabaseConnection() {
    const { data, error } = await supabaseClient
        .from("categories")
        .select("name");


    if (error) {
        console.error("Lỗi kết nối:", error.message);
        return;
    }


    console.log("Kết nối Supabase thành công!");
    console.log("Danh sách chuyên mục:", data);
}


testSupabaseConnection();

// ========================================
// THÔNG BÁO ĐĂNG NHẬP THÀNH CÔNG
// ========================================

function showLoginSuccess(fullName, role) {
    // Tạo hộp thông báo
    const modal = document.createElement("div");
    modal.className = "success-modal";

    modal.innerHTML = `
        <div class="success-modal-overlay"></div>

        <div class="success-modal-box">

            <div class="success-animation">
                <svg class="success-checkmark"
                     viewBox="0 0 100 100">

                    <circle class="success-circle"
                            cx="50" cy="50" r="45"/>

                    <path class="success-check"
                          d="M28 51 L43 66 L73 35"/>
                </svg>
            </div>

            <h2>Đăng nhập thành công!</h2>

            <p class="success-user">
                Xin chào, <strong>${escapeSuccessHTML(fullName)}</strong>
            </p>

            <p class="success-description">
                Chào mừng bạn trở lại với hệ thống NTAnphongso.
            </p>

            <div class="success-loading">
                Đang chuyển đến hệ thống...
            </div>

            <div class="success-brand">
                NHÀ NỘI TRÚ ANPHONGSÔ
            </div>

        </div>
    `;

    document.body.appendChild(modal);

    // Kích hoạt hiệu ứng chuyển động
    requestAnimationFrame(() => {
        modal.classList.add("show");
        modal.querySelector(".success-checkmark")
             .classList.add("animate");
    });

        // Chuyển trang theo vai trò sau khi hoàn tất hiệu ứng
    setTimeout(() => {
        if (role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "teacher-dashboard.html";
        }
    }, 3400);
}

// Làm sạch tên người dùng
function escapeSuccessHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// ========================================
// XỬ LÝ ĐĂNG NHẬP
// ========================================

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    const username = document.getElementById("username").value.trim();
const password = document.getElementById("password").value;

const email = username.includes("@")
    ? username
    : `${username}@students.noitruanphongso.id.vn`;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "ĐANG XÁC THỰC...";
    }

    try {
        // XÁC THỰC SUPABASE
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            alert("Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.");
            return;
        }

        // KIỂM TRA HỒ SƠ
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("full_name, role, is_active")
                .eq("id", data.user.id)
                .single();

        if (
            profileError ||
            !profile ||
            profile.is_active === false
        ) {
            await supabaseClient.auth.signOut();

            alert("Tài khoản không tồn tại hoặc đã bị khóa. Vui lòng liên hệ quản trị viên.");
            return;
        }

        // KIỂM TRA VAI TRÒ
        if (
    profile.role !== "admin" &&
    profile.role !== "teacher" &&
    profile.role !== "student"
) {
    await supabaseClient.auth.signOut();
    alert("Vai trò tài khoản không hợp lệ.");
    return;
}

        console.log("Đăng nhập thành công!");
        console.log("Họ tên:", profile.full_name);
        console.log("Vai trò:", profile.role);

        // CHỈ HIỆN THÀNH CÔNG SAU KHI KIỂM TRA ĐẦY ĐỦ
        showLoginSuccess(profile.full_name, profile.role);

    } catch (error) {
        console.error("Lỗi đăng nhập:", error);

        alert("Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "ĐĂNG NHẬP";
        }
    }
});
