
// ==========================================
// CONTACT FORM - NHA NOI TRU ANPHONGSO
// ==========================================

const SUPABASE_URL = "https://gcgrdmgzspexwxclzarn.supabase.co";

const SUPABASE_KEY = "sb_publishable_8NUqkqoW1dqw7r7FJZqZCA_cY9vVS_8";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ==========================================
// XỬ LÝ GỬI PHẢN HỒI
// ==========================================

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const submitButton = document.getElementById("contactSubmit");
        const statusElement = document.getElementById("contactFormStatus");

        const fullName = document.getElementById("contactName").value.trim();
        const email = document.getElementById("contactEmail").value.trim();
        const message = document.getElementById("contactMessage").value.trim();

        if (!fullName || !email || !message) {
            statusElement.textContent = "Vui lòng điền đầy đủ thông tin.";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Đang gửi...";
        statusElement.textContent = "";

        try {
            const { error } = await supabaseClient
                .from("contact_feedback")
                .insert([
                    {
                        full_name: fullName,
                        email: email,
                        message: message
                    }
                ]);

            if (error) throw error;

            statusElement.textContent =
                "Cảm ơn quý vị! Phản hồi đã được gửi thành công.";

            statusElement.classList.add("success");

            contactForm.reset();

        } catch (error) {
            console.error("Lỗi gửi phản hồi:", error);

            statusElement.textContent =
                "Chưa thể gửi phản hồi. Vui lòng thử lại sau.";

            statusElement.classList.remove("success");

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Gửi phản hồi";
        }
    });
}
