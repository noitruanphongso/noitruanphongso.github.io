// ==========================================
// EDUNTA - QUẢN LÝ TÀI LIỆU
// ==========================================


// 1. KHỞI TẠO SUPABASE

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. KHAI BÁO CÁC THÀNH PHẦN HTML

const managerName = document.getElementById("managerName");

const uploadForm = document.getElementById("documentUploadForm");

const uploadMessage = document.getElementById("uploadMessage");

const saveDocumentButton = document.getElementById("saveDocumentButton");

const documentList = document.getElementById("documentList");

let currentUser = null;


// 3. KIỂM TRA ĐĂNG NHẬP VÀ PHÂN QUYỀN

async function initDocumentManager() {

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {

        window.location.href = "index.html";
        return;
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
        profile.is_active !== true ||
        !["admin", "teacher"].includes(profile.role)
    ) {

        alert("Bạn không có quyền truy cập trang quản lý tài liệu.");

        await supabaseClient.auth.signOut();

        window.location.href = "index.html";

        return;
    }

    currentUser = user;

    managerName.textContent =
        profile.full_name || "Người quản lý";

    await loadDocuments();

}


// 4. KIỂM TRA ĐỊNH DẠNG FILE

function validateDocumentFile(file) {

    const allowedExtensions = [
        "pdf",
        "doc",
        "docx",
        "ppt",
        "pptx",
        "xls",
        "xlsx",
        "txt",
        "jpg",
        "jpeg",
        "png"
    ];

    const extension = file.name
        .split(".")
        .pop()
        .toLowerCase();

    if (!allowedExtensions.includes(extension)) {

        return "Định dạng file không được hỗ trợ.";
    }

    if (file.size > 50 * 1024 * 1024) {

        return "Dung lượng file không được vượt quá 50 MB.";
    }

    if (file.size === 0) {

        return "File không hợp lệ hoặc đang trống.";
    }

    return null;

}


// 5. TẠO TÊN FILE AN TOÀN

function createSafeFileName(fileName) {

    return fileName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\w.-]/g, "_")
        .replace(/_+/g, "_");
}


// 6. TẢI DANH SÁCH TÀI LIỆU

async function loadDocuments() {

    documentList.textContent = "Đang tải tài liệu...";

    const { data: documents, error } =
        await supabaseClient
            .from("learning_documents")
            .select("*")
            .order("created_at", { ascending: false });

    if (error) {
        documentList.textContent =
            "Không thể tải danh sách tài liệu: " + error.message;
        return;
    }

    documentList.replaceChildren();

    if (!documents || documents.length === 0) {
        documentList.textContent = "Chưa có tài liệu nào.";
        return;
    }

    documents.forEach(item => {

        const card = document.createElement("div");
        card.className = "information-card";

        const title = document.createElement("h4");
        title.textContent = item.title;

        const description = document.createElement("p");
        description.textContent =
            item.description || "Không có mô tả.";

        const subject = document.createElement("p");

        const subjects = {
            math: "Toán học",
            literature: "Ngữ văn",
            english: "Tiếng Anh",
            general: "Tài liệu chung"
        };

        subject.textContent =
            "Môn học: " + (subjects[item.subject] || item.subject);

        const status = document.createElement("p");
        status.textContent = item.is_published
            ? "Trạng thái: Đã công bố"
            : "Trạng thái: Bản nháp";

        const fileName = document.createElement("p");
        fileName.textContent = "Tệp: " + item.file_name;

        const publishButton = document.createElement("button");

publishButton.className = item.is_published
    ? "document-publish-btn is-published"
    : "document-publish-btn is-draft";

publishButton.innerHTML = item.is_published
    ? '<i class="fas fa-undo"></i> Thu hồi công bố'
    : '<i class="fas fa-paper-plane"></i> Công bố tài liệu';

publishButton.addEventListener("click", async function () {

    publishButton.disabled = true;

    publishButton.textContent = "Đang cập nhật...";

    const { error } = await supabaseClient
        .from("learning_documents")
        .update({
            is_published: !item.is_published,
            updated_at: new Date().toISOString()
        })
        .eq("id", item.id);

    if (error) {
        alert("Không thể cập nhật trạng thái: " + error.message);
        publishButton.disabled = false;
        publishButton.innerHTML = item.is_published
    ? '<i class="fas fa-undo"></i> Thu hồi công bố'
    : '<i class="fas fa-paper-plane"></i> Công bố tài liệu';
        return;
    }

    await loadDocuments();
});

card.append(
    title,
    description,
    subject,
    status,
    fileName,
    publishButton
);

documentList.appendChild(card);
    });
}

// 7. TẢI FILE LÊN SUPABASE STORAGE

uploadForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!currentUser) {

        alert("Phiên đăng nhập không hợp lệ.");

        return;
    }

    const title =
        document.getElementById("documentTitle").value.trim();

    const description =
        document.getElementById("documentDescription").value.trim();

    const subject =
        document.getElementById("documentSubject").value;

    const fileInput =
        document.getElementById("documentFile");

    const file = fileInput.files[0];

    if (!title || !file) {

        alert("Vui lòng nhập tên và chọn file tài liệu.");

        return;
    }

    // Kiểm tra file

    const validationError = validateDocumentFile(file);

    if (validationError) {

        alert(validationError);

        return;
    }

    saveDocumentButton.disabled = true;

    saveDocumentButton.textContent = "Đang tải lên...";

    uploadMessage.textContent = "Đang xử lý tài liệu...";

    let filePath = null;

    try {

        // Tạo đường dẫn file riêng cho tài khoản

        const safeName = createSafeFileName(file.name);

        filePath =
            `${currentUser.id}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;


        // Upload file

        const { error: uploadError } =
            await supabaseClient.storage
                .from("learning-resources")
                .upload(filePath, file, {
                    cacheControl: "3600",
                    upsert: false
                });

        if (uploadError) {

            throw uploadError;
        }


        // Lưu thông tin vào Database

        const { error: databaseError } =
            await supabaseClient
                .from("learning_documents")
                .insert({

                    title: title,

                    description: description || null,

                    subject: subject,

                    file_name: file.name,

                    file_path: filePath,

                    file_type: file.type || "unknown",

                    file_size: file.size,

                    uploaded_by: currentUser.id,

                    is_published: false

                });

        if (databaseError) {

            // Nếu lưu Database thất bại,
            // xóa file vừa tải lên để tránh file rác.

            await supabaseClient.storage
                .from("learning-resources")
                .remove([filePath]);

            filePath = null;

            throw databaseError;
        }


        // Thông báo thành công

        uploadMessage.textContent =
            "Đã lưu tài liệu thành công dưới dạng bản nháp!";

        uploadForm.reset();

        await loadDocuments();

    } catch (error) {

        console.error("Lỗi tải tài liệu:", error);

        uploadMessage.textContent =
            "Không thể tải tài liệu: " + error.message;

    } finally {

        saveDocumentButton.disabled = false;

        saveDocumentButton.textContent = "Lưu bản nháp";

    }

});


// 8. KHỞI CHẠY TRANG

initDocumentManager();