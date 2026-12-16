// Sergelen AI 9.1.0: device features only; does not contact any AI provider.
const featureStatus = document.getElementById("featureStatus");
const micButton = document.getElementById("micButton");
const installButton = document.getElementById("installButton");
function reportFeature(text) { featureStatus.textContent = text; }

let recognizer = null;
micButton.addEventListener("click", () => {
    if (recognizer) { recognizer.stop(); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { reportFeature("Энэ браузер дуу таних боломжийг дэмжихгүй байна."); return; }
    if (!window.confirm("Микрофон ашиглах уу? Дууг танихдаа браузерын үйлчилгээ дууг боловсруулж магадгүй. Нууц мэдээлэл хэлэхгүй байгаарай.")) return;
    try {
        recognizer = new Recognition();
        recognizer.lang = "mn-MN";
        recognizer.continuous = false;
        recognizer.interimResults = false;
        recognizer.onstart = () => {
            micButton.classList.add("listening");
            micButton.setAttribute("aria-pressed", "true");
            reportFeature("Сонсож байна… Монгол хэлээр ярина уу.");
        };
        recognizer.onresult = event => {
            const text = event.results[0][0].transcript;
            const box = document.getElementById("message");
            box.value = (box.value + " " + text).trim();
            box.dispatchEvent(new Event("input"));
            reportFeature("Дууг бичвэр болголоо. Илгээх товч дарж болно.");
        };
        recognizer.onerror = event => {
            const messages = {
                "not-allowed": "Микрофоны зөвшөөрөл олгогдоогүй.",
                "no-speech": "Дуу сонсогдсонгүй. Дахин оролдоорой.",
                network: "Дуу таних үйлчилгээ холбогдсонгүй.",
                "language-not-supported": "Монгол хэлний дуу танилтыг энэ төхөөрөмж дэмжихгүй."
            };
            reportFeature(messages[event.error] || "Дуу танихад алдаа гарлаа.");
        };
        recognizer.onend = () => {
            recognizer = null;
            micButton.classList.remove("listening");
            micButton.setAttribute("aria-pressed", "false");
        };
        recognizer.start();
    } catch {
        recognizer = null;
        reportFeature("Микрофоныг эхлүүлж чадсангүй.");
    }
});

let readingButton = null;
function addSpeechAction(actions, text) {
    const button = document.createElement("button");
    button.className = "action-button";
    button.textContent = "🔊 Уншуулах";
    button.type = "button";
    button.onclick = () => {
        if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
            reportFeature("Энэ төхөөрөмж дуугаар унших боломжийг дэмжихгүй.");
            return;
        }
        if (readingButton === button) {
            speechSynthesis.cancel();
            button.textContent = "🔊 Уншуулах";
            readingButton = null;
            return;
        }
        if (readingButton) readingButton.textContent = "🔊 Уншуулах";
        speechSynthesis.cancel();
        const voices = speechSynthesis.getVoices();
        const mongolian = voices.find(voice => /^mn(?:-|_|$)/i.test(voice.lang));
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "mn-MN";
        if (!mongolian) {
    readingButton = null;
    reportFeature(
        "Монгол хэлний уншигч дуу хоолой олдсонгүй."
    );
    return;
}

utterance.voice = mongolian;
        readingButton = button;
        button.textContent = "■ Зогсоох";
        const finish = () => {
            if (readingButton === button) {
                button.textContent = "🔊 Уншуулах";
                readingButton = null;
            }
        };
        utterance.onend = finish;
        utterance.onerror = () => { finish(); reportFeature("Унших боломжгүй байна. Төхөөрөмжийн дууны тохиргоог шалгана уу."); };
        speechSynthesis.speak(utterance);
    };
    actions.appendChild(button);
}

let installPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
});
window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installButton.textContent = "Суулгасан";
    reportFeature("Сэргэлэн AI суулгагдлаа.");
});
installButton.addEventListener("click", async () => {
    if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
        reportFeature("Сэргэлэн AI аль хэдийн апп горимоор ажиллаж байна.");
        return;
    }
    if (installPrompt) {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        installPrompt = null;
        reportFeature(choice.outcome === "accepted" ? "Апп суулгах хүсэлтийг зөвшөөрлөө." : "Суулгалтыг цуцаллаа.");
        return;
    }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    reportFeature(ios
        ? "Safari-д хуваалцах товч → Add to Home Screen (Үндсэн дэлгэцэд нэмэх)."
        : "Браузерын ⋮ цэснээс Install app эсвэл Add to Home screen сонгоно уу. Энэ сонголт төхөөрөмжөөс хамаарна.");
});

if ("serviceWorker" in navigator && ["http:", "https:"].includes(location.protocol)) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {
            reportFeature("Офлайн суулгалтын бэлтгэл амжилтгүй. Сайтыг энгийнээр ашиглаж болно.");
        });
    });
}
window.addEventListener("offline", () => reportFeature("Офлайн горим: бэлэн жишээ хариултууд ажиллана."));
window.addEventListener("online", () => reportFeature("Интернэт холболт сэргэсэн. Демо хариултууд хэвээр."));
