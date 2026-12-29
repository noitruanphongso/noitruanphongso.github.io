// ==========================================
// STUDENT DASHBOARD - EduNTA
// ==========================================

// 1. KẾT NỐI SUPABASE

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. CÁC PHẦN TỬ GIAO DIỆN

const studentName = document.getElementById("studentName");
const welcomeName = document.getElementById("welcomeName");

const logoutButton = document.getElementById("logoutButton");

const passwordModal = document.getElementById("passwordModal");
const passwordForm = document.getElementById("studentPasswordForm");

const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");

const passwordMessage = document.getElementById("passwordMessage");
const changePasswordButton = document.getElementById("changePasswordButton");
// Phần tử hiển thị tài liệu học tập
const studentDocumentList = document.getElementById("studentDocumentList");
const documentViewerModal = document.getElementById("documentViewerModal");
const documentViewerTitle = document.getElementById("documentViewerTitle");
const pdfViewerPages = document.getElementById("pdfViewerPages");
const closeDocumentViewer = document.getElementById("closeDocumentViewer");
const downloadCurrentDocument = document.getElementById("downloadCurrentDocument");
const toggleDocumentFullscreen = document.getElementById("toggleDocumentFullscreen");
const zoomOutPdf = document.getElementById("zoomOutPdf");
const zoomInPdf = document.getElementById("zoomInPdf");
const pdfZoomLevel = document.getElementById("pdfZoomLevel");

// Mức phóng đại PDF mặc định: 125%
let pdfZoom = 1.25;

let currentDocument = null;
let pdfRenderTask = null;
// CẤU HÌNH PDF.JS
if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}
closeDocumentViewer.addEventListener("click", function () {
    pdfViewerPages.innerHTML = `
        <p class="pdf-viewer-loading">
            Chọn tài liệu để bắt đầu xem.
        </p>
    `;

    documentViewerModal.hidden = true;
    document.body.style.overflow = "";
    currentDocument = null;
});
// PHÓNG TO / THU NHỎ KHUNG XEM TÀI LIỆU
toggleDocumentFullscreen.addEventListener("click", function () {
    documentViewerModal.classList.toggle("fullscreen");

    const isFullscreen =
        documentViewerModal.classList.contains("fullscreen");

    toggleDocumentFullscreen.textContent = isFullscreen
        ? "⛶ Thu nhỏ"
        : "⛶ Phóng to";
});
// ==========================================
// HIỂN THỊ PDF BẰNG PDF.JS
// ==========================================

async function renderPdfDocument(pdfData) {
    pdfViewerPages.innerHTML = `
        <p class="pdf-viewer-loading">
            Đang tải tài liệu PDF...
        </p>
    `;

    if (!window.pdfjsLib) {
        throw new Error("Thư viện PDF.js chưa được tải.");
    }

    const pdf = await pdfjsLib.getDocument({
        data: pdfData
    }).promise;

    pdfViewerPages.innerHTML = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);

        const viewport = page.getViewport({
            scale: pdfZoom
        });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        pdfViewerPages.appendChild(canvas);

        await page.render({
            canvasContext: context,
            viewport: viewport
        }).promise;
    }

    pdfZoomLevel.textContent = Math.round(pdfZoom * 100) + "%";
}
// ĐIỀU CHỈNH ĐỘ PHÓNG ĐẠI PDF
zoomInPdf.addEventListener("click", async function () {
    if (!currentDocument) return;

    pdfZoom = Math.min(pdfZoom + 0.25, 3);
    await reloadCurrentPdf();
});

zoomOutPdf.addEventListener("click", async function () {
    if (!currentDocument) return;

    pdfZoom = Math.max(pdfZoom - 0.25, 0.5);
    await reloadCurrentPdf();
});

// TẢI LẠI PDF VỚI KÍCH THƯỚC MỚI
async function reloadCurrentPdf() {
    if (!currentDocument) return;

    try {
        const { data, error } = await supabaseClient.storage
            .from("learning-resources")
            .createSignedUrl(currentDocument.file_path, 300);

        if (error) throw error;

        const response = await fetch(data.signedUrl);

        if (!response.ok) {
            throw new Error("Không thể tải PDF.");
        }

        const pdfData = await response.arrayBuffer();

        await renderPdfDocument(pdfData);

    } catch (error) {
        console.error("Lỗi điều chỉnh kích thước PDF:", error);
        alert("Không thể điều chỉnh kích thước tài liệu.");
    }
}
// TẢI TÀI LIỆU ĐANG ĐƯỢC MỞ
downloadCurrentDocument.addEventListener("click", async function () {
    if (!currentDocument) return;

    downloadCurrentDocument.disabled = true;
    downloadCurrentDocument.textContent = "Đang tải...";

    try {
        const { data, error } = await supabaseClient.storage
            .from("learning-resources")
            .createSignedUrl(currentDocument.file_path, 300, {
                download: currentDocument.file_name
            });

        if (error) throw error;

        const link = document.createElement("a");
        link.href = data.signedUrl;
        link.download = currentDocument.file_name;

        document.body.appendChild(link);
        link.click();
        link.remove();

    } catch (error) {
        console.error("Lỗi tải tài liệu:", error);
        alert("Không thể tải tài liệu. Vui lòng thử lại.");
    } finally {
        downloadCurrentDocument.disabled = false;
        downloadCurrentDocument.textContent = "↓ Tải xuống";
    }
});


// 3. ĐĂNG XUẤT

async function logoutStudent() {
    // Xóa cờ phiên đăng nhập để lần đăng nhập tiếp theo Phi hành gia NTA xuất hiện lại
    sessionStorage.removeItem("edunta_nta_astronaut_session");
    await supabaseClient.auth.signOut();
    window.location.href = "index.html";
}

logoutButton.addEventListener("click", logoutStudent);


// 4. KIỂM TRA TÀI KHOẢN HỌC SINH

async function initializeStudentDashboard() {

    try {

        const {
            data: { user },
            error: userError
        } = await supabaseClient.auth.getUser();

        if (userError || !user) {
            window.location.href = "index.html";
            return;
        }

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("full_name, role, is_active, must_change_password")
                .eq("id", user.id)
                .single();

        if (
            profileError ||
            !profile ||
            profile.role !== "student" ||
            !profile.is_active
        ) {
            await supabaseClient.auth.signOut();
            window.location.href = "index.html";
            return;
        }

        // Chỉ hiển thị trang sau khi xác thực thành công
        document.body.style.visibility = "visible";

        // Hiển thị tên học sinh
        const name = profile.full_name || "Học sinh";
        // Tải thư viện tài liệu đã được công bố

        studentName.textContent = name;
        welcomeName.textContent = name;

        await loadStudentDocuments();

        // Kiểm tra yêu cầu đổi mật khẩu
        if (profile.must_change_password) {
            passwordModal.hidden = false;

            // Không cho thao tác ra ngoài modal
            document.body.style.overflow = "hidden";
        }

    } catch (error) {

        console.error("Lỗi khởi tạo trang học sinh:", error);

        window.location.href = "index.html";

    }

}


// ==========================================
// 5. XỬ LÝ ĐỔI MẬT KHẨU
// ==========================================

passwordForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    passwordMessage.textContent = "";
    passwordMessage.style.color = "#C0392B";

    const current = currentPassword.value;
    const newPass = newPassword.value;
    const confirmPass = confirmPassword.value;

    if (!current || !newPass || !confirmPass) {
        passwordMessage.textContent =
            "Vui lòng nhập đầy đủ thông tin.";
        return;
    }

    if (newPass.length < 8) {
        passwordMessage.textContent =
            "Mật khẩu mới phải có ít nhất 8 ký tự.";
        return;
    }

    if (newPass === current) {
        passwordMessage.textContent =
            "Mật khẩu mới phải khác mật khẩu hiện tại.";
        return;
    }

    if (newPass !== confirmPass) {
        passwordMessage.textContent =
            "Mật khẩu xác nhận không khớp.";
        return;
    }

    changePasswordButton.disabled = true;
    changePasswordButton.textContent = "ĐANG XỬ LÝ...";

    try {

        const { data, error } =
            await supabaseClient.functions.invoke(
                "manage-students",
                {
                    body: {
                        action: "complete_password_change",
                        current_password: current,
                        new_password: newPass
                    }
                }
            );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(
                data?.message ||
                "Không thể hoàn tất quá trình đổi mật khẩu."
            );
        }

        // Thông báo thành công.
        passwordMessage.style.color = "#198754";
        passwordMessage.textContent =
            "Đổi mật khẩu thành công!";

        changePasswordButton.textContent = "HOÀN TẤT";

        // Xóa các trường mật khẩu.
        passwordForm.reset();

        setTimeout(() => {
            window.location.reload();
        }, 1200);

    } catch (error) {

        console.error("Lỗi đổi mật khẩu:", error);

        passwordMessage.style.color = "#C0392B";

        passwordMessage.textContent =
            error.message ||
            "Đã xảy ra lỗi. Vui lòng thử lại.";

        changePasswordButton.disabled = false;
        changePasswordButton.textContent =
            "Xác nhận đổi mật khẩu";

    }

});


// ==========================================
// 6. ĐIỀU HƯỚNG 5 TAB HỌC SINH
// ==========================================

const navigationItems = document.querySelectorAll(".student-nav-item");
const tabContents = document.querySelectorAll(".student-tab-content");

navigationItems.forEach(item => {

    item.addEventListener("click", function () {

        const selectedTab = this.dataset.tab;
        // Đặt lại danh sách khi rời tab Trò chơi
        const gamesFrame = document.querySelector(
            '[data-tab-panel="games"].active iframe'
        );

        if (gamesFrame && selectedTab !== "games") {
            gamesFrame.src = gamesFrame.src;
        }
        // Bỏ trạng thái active ở tất cả nút
        navigationItems.forEach(nav => {
            nav.classList.remove("active");
        });

        // Ẩn tất cả nội dung
        tabContents.forEach(content => {
            content.classList.remove("active");
        });

        // Kích hoạt nút được chọn
        this.classList.add("active");

        // Hiển thị nội dung tương ứng
        const selectedContent = document.querySelector(
            `[data-tab-panel="${selectedTab}"]`
        );

        if (selectedContent) {
            selectedContent.classList.add("active");
        }

    });

});

// ==========================================
// 8. THƯ VIỆN TÀI LIỆU HỌC SINH
// ==========================================

// ==========================================
// TẢI VÀ HIỂN THỊ TÀI LIỆU HỌC SINH
// ==========================================

async function loadStudentDocuments() {
    studentDocumentList.textContent = "Đang tải tài liệu...";

    const { data: documents, error } = await supabaseClient
        .from("learning_documents")
        .select("id, title, description, subject, file_name, file_path, file_type, file_size, created_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Lỗi tải tài liệu:", error);
        studentDocumentList.textContent = "Không thể tải tài liệu.";
        return;
    }

    if (!documents || documents.length === 0) {
        studentDocumentList.textContent = "Hiện chưa có tài liệu được công bố.";
        return;
    }

    studentDocumentList.innerHTML = "";

    documents.forEach((item) => {
        const card = document.createElement("div");
        card.className = "document-card";
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", "Mở tài liệu " + item.title);

        const icon = document.createElement("div");
        icon.className = "document-card-icon";
        icon.textContent = "📚";

        const subject = document.createElement("span");
        subject.className = "document-card-subject";
        subject.textContent = item.subject || "Tài liệu học tập";

        const title = document.createElement("h3");
        title.textContent = item.title;

        const description = document.createElement("p");
        description.textContent = item.description || "Chưa có mô tả.";

        const fileName = document.createElement("small");
        fileName.textContent = item.file_name || "Tệp tài liệu";

        card.appendChild(icon);
        card.appendChild(subject);
        card.appendChild(title);
        card.appendChild(description);
        card.appendChild(fileName);

// BẤM VÀO KHUNG ĐỂ MỞ TÀI LIỆU
async function openDocument() {
    currentDocument = item;

    pdfViewerPages.innerHTML = `
        <p class="pdf-viewer-loading">
            Đang chuẩn bị tài liệu...
        </p>
    `;

    documentViewerTitle.textContent = item.title;
    documentViewerModal.hidden = false;
    document.body.style.overflow = "hidden";

    try {
        const { data, error } = await supabaseClient.storage
            .from("learning-resources")
            .createSignedUrl(item.file_path, 300);

        if (error) throw error;

        const fileType = (item.file_type || "").toLowerCase();
        const fileName = (item.file_name || "").toLowerCase();

        if (fileType.includes("pdf") || fileName.endsWith(".pdf")) {
            const response = await fetch(data.signedUrl);

            if (!response.ok) {
                throw new Error("Không thể tải nội dung PDF.");
            }

            const pdfData = await response.arrayBuffer();
            await renderPdfDocument(pdfData);
        }
        else if (fileType.includes("image")) {
            pdfViewerPages.innerHTML = "";

            const image = document.createElement("img");
            image.src = data.signedUrl;
            image.alt = item.title;
            image.style.maxWidth = "100%";
            image.style.height = "auto";

            pdfViewerPages.appendChild(image);
        }
        else {
            pdfViewerPages.innerHTML = `
                <div class="pdf-viewer-loading">
                    <h2>📄 Tài liệu đã sẵn sàng</h2>
                    <p>Định dạng này chưa hỗ trợ xem trực tiếp.</p>
                    <p>Vui lòng sử dụng nút Tải xuống.</p>
                </div>
            `;
        }

    } catch (error) {
        console.error("Lỗi mở tài liệu:", error);

        pdfViewerPages.innerHTML = `
            <p class="pdf-viewer-loading">
                Không thể hiển thị tài liệu. Vui lòng thử lại.
            </p>
        `;
    }
}
        card.addEventListener("click", openDocument);

        card.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openDocument();
            }
        });

        studentDocumentList.appendChild(card);
    });
}
// ==========================================
// 7. KHỞI ĐỘNG TRANG HỌC SINH
// ==========================================

initializeStudentDashboard();