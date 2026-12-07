
document.addEventListener("DOMContentLoaded", function () {

    const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";
    const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

    const form = document.getElementById("studentLookupForm");
    const examNumberInput = document.getElementById("examNumber");
    const message = document.getElementById("lookupMessage");
    const result = document.getElementById("lookupResult");

    if (!form || !examNumberInput || !message || !result) {
        return;
    }

    if (!window.supabase) {
        message.textContent = "Không thể tải dịch vụ tra cứu. Vui lòng thử lại.";
        return;
    }

    const supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.style.color = isError ? "#c0392b" : "#247a45";
    }

    function createResultRow(label, value) {
        const row = document.createElement("div");
        row.className = "lookup-result-row";

        const title = document.createElement("span");
        title.textContent = label;

        const content = document.createElement("strong");
        content.textContent = value ?? "Chưa có điểm";

        row.append(title, content);

        return row;
    }

    function showResult(student) {
        result.innerHTML = "";

        const heading = document.createElement("h3");
        heading.textContent = "KẾT QUẢ HỌC TẬP";

        const name = document.createElement("p");
        name.className = "lookup-student-name";
        name.textContent = student.full_name;

        result.append(
            heading,
            name,
            createResultRow("Toán", student.math_score),
            createResultRow("Ngữ văn", student.literature_score),
            createResultRow("Tiếng Anh", student.english_score)
        );

        result.hidden = false;
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const examNumber = examNumberInput.value.trim();

        result.hidden = true;
        result.innerHTML = "";

        if (!examNumber) {
            showMessage("Vui lòng nhập số báo danh.", true);
            examNumberInput.focus();
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Đang tra cứu...";

        showMessage("Đang tìm kiếm kết quả học tập...");

        try {
            const { data, error } = await supabaseClient.rpc(
                "lookup_student_grades",
                {
                    p_exam_number: examNumber
                }
            );

            if (error) {
                throw error;
            }

            if (!data || data.length === 0) {
                showMessage(
                    "Không tìm thấy số báo danh. Vui lòng kiểm tra lại.",
                    true
                );
                return;
            }

            showResult(data[0]);
            showMessage("Tra cứu kết quả thành công.");

        } catch (error) {
            console.error("Lỗi tra cứu kết quả:", error);

            showMessage(
                "Không thể tra cứu lúc này. Vui lòng thử lại sau.",
                true
            );

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "TRA CỨU";
        }
    });

});
