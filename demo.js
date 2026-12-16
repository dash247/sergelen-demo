/* Offline demonstration. No keys, model calls, or web requests. */
function demoAnswer(message) {
    const q = String(message || "").toLowerCase().trim();
    const math = q.match(/(-?\d{1,6})\s*([×x*+−\-÷/])\s*(-?\d{1,6})/);
    if (math) {
        const a = Number(math[1]), b = Number(math[3]), op = math[2];
        const result = ["×", "x", "*"].includes(op) ? a * b :
            op === "+" ? a + b : ["−", "-"].includes(op) ? a - b :
            b === 0 ? null : a / b;
        return result === null ? "0-д хуваах боломжгүй." :
            (a === 125 && b === 24 && ["×","x","*"].includes(op)) ?
            "125 × 24 = 3000\n\n24-ийг 8 × 3 гэж задлан бодъё.\n1. 125 × 8 = 1000\n2. 1000 × 3 = 3000\n\nХариу: 3000." :
            a + " " + op + " " + b + " = " + result;
    }
    if (/javascript|массив|array/.test(q)) return "JavaScript массивын энгийн жишээ:\n\nconst fruits = ['Алим', 'Банана', 'Жүрж'];\nfruits.push('Усан үзэм');\nconsole.log(fruits);\n\nМассив бол олон утгыг нэг хувьсагчид хадгалах бүтэц. push() нь шинэ элемент нэмнэ.";
    if (/пифагор|pythagor/.test(q)) return "Пифагорын теорем: тэгш өнцөгт гурвалжны хоёр катетын квадратын нийлбэр гипотенузын квадраттай тэнцэнэ.\n\na² + b² = c²\n\nЖишээ: a = 3, b = 4 бол 3² + 4² = 9 + 16 = 25. Иймээс c = 5.";
    if (/нийслэл/.test(q)) return "Монгол Улсын нийслэл — Улаанбаатар.\nЯпон улсын нийслэл — Токио.\nӨмнөд Солонгосын нийслэл — Сөүл.";
    if (/мэдээ|интернэт|хайж/.test(q)) return "Энэ бол туршилтын веб хувилбар. Интернэт хайлт идэвхгүй учраас өнөөдрийн мэдээг шалгаж чадахгүй.";
    if (/танилцуул|чи хэн|сайн байна|sain|hello/.test(q)) return "Сайн байна уу? Би Сэргэлэн AI-ийн туршилтын интерфэйс. Монгол хэлээр чатлах, энгийн бодлого болон жишээ асуултыг туршиж болно.";
    return "Энэ демо нь бодит AI-тай холбогдоогүй. 125 × 24, Монголын нийслэл эсвэл JavaScript массивын тухай асуугаад туршаарай.";
}
async function demoFetch(url, options) {
    if (url !== "/chat") throw new Error("Демо зөвхөн чат дэмжинэ.");
    const payload = JSON.parse(options.body);
    if (options.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const answer = demoAnswer(payload.messages?.at(-1)?.content);
    await new Promise((resolve, reject) => {
        const stop = () => { clearTimeout(timer); reject(new DOMException("Aborted", "AbortError")); };
        const timer = setTimeout(() => { options.signal?.removeEventListener("abort",stop); resolve(); }, 300);
        options.signal?.addEventListener("abort",stop,{once:true});
    });
    return new Response(JSON.stringify({reply:answer}),{headers:{"Content-Type":"application/json; charset=utf-8"}});
}
