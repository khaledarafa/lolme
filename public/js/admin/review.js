
import {
    db,
    collection,
    query,
    where,
    getDocs,
    updateDoc,
    doc,
    deleteDoc,
    getDoc,
    writeBatch
} from "/js/firebase.js";

const box = document.getElementById("questions-box");

// إنشاء زر موافقة الكل
const approveAllBtn = document.createElement("button");
approveAllBtn.textContent = "✅ موافقة على الكل";
approveAllBtn.style.cssText = `
    background: #16a34a;
    color: white;
    padding: 12px 22px;
    margin: 10px;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 16px;
    font-weight: bold;
`;

box.parentElement.insertBefore(approveAllBtn, box);

async function loadQuestions() {
    const q = query(
        collection(db, "questions"),
        where("approved", "==", false)
    );

    const snap = await getDocs(q);

    box.innerHTML = "";

    snap.forEach((docSnap) => {
        const data = docSnap.data();
        const id = docSnap.id;

        const div = document.createElement("div");
        div.className = "question-card";

        div.style = `
            background:#111827;
            padding:15px;
            margin:10px;
            border-radius:10px;
        `;

        let optionsHTML = "";

        if (data.type === "choice" && data.options) {
            optionsHTML = `
                <div class="options-grid">
                    <span>1️⃣ ${data.options[0] || ""}</span>
                    <span>2️⃣ ${data.options[1] || ""}</span>
                    <span>3️⃣ ${data.options[2] || ""}</span>
                    <span>4️⃣ ${data.options[3] || ""}</span>
                </div>
            `;
        }

        const imageHtml = data.image
            ? `<img src="${data.image}" class="review-img" />`
            : "";

        div.innerHTML = `
            ${imageHtml}
            <h3>${data.text}</h3>
            <p>🧠 النوع: ${data.type === "choice" ? "اختيارات" : "كتابة"}</p>
            <p>📂 ${data.category}</p>
            ${optionsHTML}
            <p>✅ الصح: ${data.correct}</p>
            <p>💡 التلميح: ${data.hint || "❌ مفيش تلميح"}</p>
            <button data-id="${id}" class="approve">✅ موافقة</button>
            <button data-id="${id}" class="delete">❌ حذف</button>
            <button data-id="${id}" class="edit">✏️ تعديل</button>
        `;

        box.appendChild(div);
    });

    approveAllBtn.disabled = snap.empty;
    approveAllBtn.textContent = snap.empty
        ? "✅ لا توجد أسئلة للموافقة"
        : `✅ موافقة على الكل (${snap.size})`;

    addEvents();
}

// الموافقة على جميع الأسئلة المعلقة
approveAllBtn.onclick = async () => {
    const confirmed = confirm(
        "هل أنت متأكد من الموافقة على جميع الأسئلة المعلقة؟"
    );

    if (!confirmed) return;

    approveAllBtn.disabled = true;
    approveAllBtn.textContent = "⏳ جاري الموافقة...";

    try {
        const q = query(
            collection(db, "questions"),
            where("approved", "==", false)
        );

        const snap = await getDocs(q);

        if (snap.empty) {
            alert("لا توجد أسئلة معلقة.");
            return;
        }

        // تقسيم العمليات إلى دفعات، كل دفعة بحد أقصى 500
        const docs = snap.docs;

        for (let i = 0; i < docs.length; i += 500) {
            const batch = writeBatch(db);
            const chunk = docs.slice(i, i + 500);

            chunk.forEach((questionDoc) => {
                batch.update(questionDoc.ref, {
                    approved: true
                });
            });

            await batch.commit();
        }

        alert(`تمت الموافقة على ${docs.length} سؤال بنجاح ✅`);

        await loadQuestions();

    } catch (error) {
        console.error("Approve all error:", error);
        alert("حصل خطأ أثناء الموافقة على الأسئلة.");

    } finally {
        approveAllBtn.disabled = false;
    }
};

function addEvents() {
    document.querySelectorAll(".approve").forEach(btn => {
        btn.onclick = async () => {
            const id = btn.dataset.id;

            await updateDoc(doc(db, "questions", id), {
                approved: true
            });

            loadQuestions();
        };
    });

    document.querySelectorAll(".delete").forEach(btn => {
        btn.onclick = async () => {
            const id = btn.dataset.id;

            await deleteDoc(doc(db, "questions", id));

            loadQuestions();
        };
    });

    document.querySelectorAll(".edit").forEach(btn => {
        btn.onclick = async () => {
            const id = btn.dataset.id;
            const parent = btn.parentElement;

            const oldForm = parent.querySelector(".edit-form");

            if (oldForm) {
                oldForm.remove();
                return;
            }

            const ref = doc(db, "questions", id);
            const snap = await getDoc(ref);
            const data = snap.data();

            const form = document.createElement("div");
            form.className = "edit-form";

            form.innerHTML = `
                <input class="edit-text" />

                <input class="edit-opt" />
                <input class="edit-opt" />
                <input class="edit-opt" />
                <input class="edit-opt" />

                <input class="edit-correct" />
                <textarea class="edit-hint" placeholder="💡 التلميح"></textarea>
                <button class="save-edit">💾 حفظ</button>
            `;

            form.querySelector(".edit-text").value = data.text;

            const inputs = form.querySelectorAll(".edit-opt");

            if (data.type === "choice" && data.options) {
                inputs[0].value = data.options[0] || "";
                inputs[1].value = data.options[1] || "";
                inputs[2].value = data.options[2] || "";
                inputs[3].value = data.options[3] || "";
            } else {
                inputs.forEach(inp => inp.style.display = "none");
            }

            form.querySelector(".edit-correct").value = data.correct;
            form.querySelector(".edit-hint").value = data.hint || "";

            parent.appendChild(form);

            form.querySelector(".save-edit").onclick = async () => {
                const newText = form.querySelector(".edit-text").value;

                const newOptions = Array.from(
                    form.querySelectorAll(".edit-opt")
                ).map(inp => inp.value);

                const newCorrect = form.querySelector(".edit-correct").value;
                const newHint = form.querySelector(".edit-hint").value;

                await updateDoc(doc(db, "questions", id), {
                    text: newText,
                    options: newOptions,
                    correct: newCorrect,
                    hint: newHint,
                    approved: false
                });

                form.remove();
                loadQuestions();
            };
        };
    });
}

loadQuestions();
