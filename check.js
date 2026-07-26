// ==========================================
// 1. ดึงท่อเชื่อมฐานข้อมูลและเครื่องมือ Firebase
// ==========================================
import { db } from "./firebase.js";
import { 
    doc, 
    setDoc, 
    deleteDoc, 
    collection, 
    getDocs 
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// ==========================================
// 2. กำหนดค่าเริ่มต้นและตัวแปรหลัก
// ==========================================
const rooms = ["1/1","1/2","2/1","2/2","3/1","3/2","4/1","4/2","5/1","5/2","6/1","6/2"];
const MAX_IMAGES = 3; // จำกัด 3 รูป
const state = {}; // ตู้เก็บสถานะบนหน้าจอ (เก็บสถานะ status และ array รูปภาพ)

const roomGrid = document.getElementById('roomGrid');
const dateInput = document.getElementById('inspectDate');
const submitBtn = document.getElementById('submitBtn');
const hint = document.getElementById('submitHint');

// ดึงชื่อคนล็อกอินมาแสดงผล
const savedUser = (localStorage.getItem("currentUser") || "").trim().replace(/\s+/g, ' ') || "ไม่ระบุชื่อผู้ตรวจ";
const greetingEl = document.getElementById("userGreeting");
if (greetingEl) {
    greetingEl.textContent = savedUser;
    greetingEl.title = savedUser;
}

// ตั้งค่าวันที่เริ่มต้นเป็นวันนี้
const today = new Date();
dateInput.value = today.toISOString().split('T')[0];

function roomId(name){ 
    return 'r' + name.replace('/', '-'); 
}

// ==========================================
// 3. ฟังก์ชันสร้างโครงสร้างกล่องห้องเรียน (UI Template)
// ==========================================
function cardTemplate(name){
    const id = roomId(name);
    return `
    <div id="${id}" class="room-card bg-white/70 backdrop-blur-md rounded-2xl border border-sky-100/80 shadow-sm p-5 flex flex-col gap-4 transition-all duration-300 hover:shadow-md hover:border-sky-200/50" data-status="">
      
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-50 to-blue-50 text-sky-600 flex items-center justify-center font-black text-base border border-sky-100/60 shadow-sm">${name}</span>
          <div>
            <p class="font-extrabold text-slate-700 text-sm tracking-wide">ห้องเรียน ม.${name}</p>
            <p id="${id}-status-label" class="text-xs font-semibold text-slate-400 mt-0.5 flex items-center gap-1">
               <span class="w-1.5 h-1.5 rounded-full bg-slate-300"></span> รอการตรวจผล
            </p>
          </div>
        </div>
        
        <div id="${id}-stamp" class="hidden w-7 h-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm shadow-emerald-200">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 bg-slate-100/60 p-1 rounded-xl border border-slate-200/30">
        <button type="button" onclick="setStatus('${id}','clean')" id="${id}-btn-clean"
          class="inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all text-slate-500 hover:text-slate-700">
          ✨ สะอาด
        </button>
        <button type="button" onclick="setStatus('${id}','dirty')" id="${id}-btn-dirty"
          class="inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all text-slate-500 hover:text-rose-600">
          ❌ ไม่สะอาด
        </button>
      </div>

      <div id="${id}-detail" class="hidden flex flex-col gap-3.5 pt-3.5 border-t border-dashed border-slate-200/60">
        <div>
          <label class="text-[11px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider block">เหตุผลที่ไม่สะอาด</label>
          <input type="text" id="${id}-note" placeholder="เช่น มีเศษขยะใต้โต๊ะเรียน, ถังขยะเต็ม..."
            class="w-full text-xs font-medium rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all">
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">รูปภาพหลักฐาน</label>
            <span id="${id}-img-count" class="text-[10px] font-extrabold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">0 / ${MAX_IMAGES}</span>
          </div>
          
          <div id="${id}-previews" class="grid grid-cols-3 gap-2 mb-2.5"></div>
          
          <label id="${id}-upload-label"
            class="flex items-center justify-center gap-1.5 text-xs font-bold text-sky-600 border border-dashed border-sky-200 bg-sky-50/50 rounded-xl py-2.5 cursor-pointer hover:bg-sky-50 hover:border-sky-300 transition-all shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
            เพิ่มรูปถ่ายหลักฐาน
            <input type="file" accept="image/*" multiple class="hidden" onchange="handleImages('${id}', this)">
          </label>
        </div>
      </div>
    </div>`;
}

// สั่งวาดกล่องการ์ดลงหน้าจอ และเตรียมพื้นที่จัดเก็บข้อมูลของแต่ละห้อง
roomGrid.innerHTML = rooms.map(cardTemplate).join('');
rooms.forEach(name => {
    state[roomId(name)] = { status: null, images: [] };
});

// ดันฟังก์ชันต่าง ๆ ขึ้นไปที่ระดับ Window เพื่อให้ปุ่มบน HTML เรียกใช้ได้
window.setStatus = setStatus;
window.handleImages = handleImages;
window.removeImage = removeImage;

// ==========================================
// 4. ระบบเปลี่ยนสีกระเบื้องห้องตามการเลือก (สะอาด/ไม่สะอาด)
// ==========================================
function setStatus(id, status){
    state[id].status = status;
    const card = document.getElementById(id);
    const cleanBtn = document.getElementById(id + '-btn-clean');
    const dirtyBtn = document.getElementById(id + '-btn-dirty');
    const detail = document.getElementById(id + '-detail');
    const label = document.getElementById(id + '-status-label');
    const stamp = document.getElementById(id + '-stamp');

    cleanBtn.className = "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all text-slate-500 hover:text-slate-700";
    dirtyBtn.className = "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all text-slate-500 hover:text-rose-600";
    stamp.classList.remove('flex', 'stamp-active');
    stamp.classList.add('hidden');

    if(status === 'clean'){
      cleanBtn.className = "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all bg-white text-emerald-600 shadow-sm border border-slate-200/20";
      detail.classList.add('hidden');
      card.className = "room-card bg-emerald-50/60 backdrop-blur-md rounded-2xl border border-emerald-200/70 shadow-sm p-5 flex flex-col gap-4 transition-all duration-300";
      label.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> ผ่านการตรวจความสะอาด`;
      label.className = "text-xs font-bold text-emerald-600 mt-0.5 flex items-center gap-1";
      stamp.classList.remove('hidden');
      stamp.classList.add('flex', 'stamp-active');
    } else {
      dirtyBtn.className = "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all bg-white text-rose-600 shadow-sm border border-slate-200/20";
      detail.classList.remove('hidden');
      card.className = "room-card bg-rose-50/50 backdrop-blur-md rounded-2xl border border-rose-200/60 shadow-sm p-5 flex flex-col gap-4 transition-all duration-300";
      label.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span> พบจุดที่ไม่สะอาด`;
      label.className = "text-xs font-bold text-rose-500 mt-0.5 flex items-center gap-1";
    }
}

// ==========================================
// 5. ระบบจัดการรูปภาพพรีวิวและการอัปโหลด
// ==========================================
function handleImages(id, input){
    const files = Array.from(input.files || []);
    const room = state[id];
    const remaining = MAX_IMAGES - room.images.length;

    if(remaining <= 0) return;

    files.slice(0, remaining).forEach(file => {
      const reader = new FileReader();
      reader.onload = e => {
        room.images.push({ name: file.name, dataUrl: e.target.result });
        renderPreviews(id);
      };
      reader.readAsDataURL(file);
    });
    input.value = '';
}

function removeImage(id, index){
    state[id].images.splice(index, 1);
    renderPreviews(id);
}

function renderPreviews(id){
    const room = state[id];
    const container = document.getElementById(id + '-previews');
    const count = document.getElementById(id + '-img-count');
    const uploadLabel = document.getElementById(id + '-upload-label');

    count.textContent = `${room.images.length} / ${MAX_IMAGES}`;

    container.innerHTML = room.images.map((img, i) => `
      <div class="relative aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm">
        <img src="${img.dataUrl}" alt="${img.name}" class="w-full h-full object-cover">
        <button type="button" onclick="removeImage('${id}', ${i})"
          class="absolute top-1 right-1 w-5 h-5 flex items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>`).join('');

    if(room.images.length >= MAX_IMAGES){
      uploadLabel.classList.add('hidden');
    } else {
      uploadLabel.classList.remove('hidden');
    }
}

// ==========================================
// 6. ระบบส่งข้อมูลขึ้น Firebase และเคลียร์ข้อมูลที่เกิน 7 วัน
// ==========================================
submitBtn.addEventListener('click', async () => {
    
    // 6.1 ตรวจสอบว่าเช็คห้องเรียนครบถ้วนหรือยัง
    const unchecked = rooms.filter(name => !state[roomId(name)].status);
    if(unchecked.length > 0){
      hint.textContent = `⚠️ ยังไม่ได้ตรวจอีก ${unchecked.length} ห้อง: (${unchecked.join(', ')})`;
      hint.className = "text-center text-sm text-rose-500 font-bold mt-3";
      return;
    }

    // ล็อกหน้าจอปุ่มเซฟเพื่อป้องกันการกดเบิ้ล
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg> กำลังบันทึกลงคลาวด์...`;
    hint.textContent = "";

    const targetDate = dateInput.value; 

    // [จุดแก้ไขสำคัญ] แพ็กข้อมูลโดยดึงค่าสดใหม่จากช่อง Input โดยตรงทาง ID
    const cleanData = {};
    rooms.forEach(name => {
        const id = roomId(name);
        const currentRoomState = state[id];
        
        // เข้าถึง Element Input ของห้องนั้นสดๆ
        const noteInputEl = document.getElementById(`${id}-note`);
        const actualNote = noteInputEl ? noteInputEl.value.trim() : '';

        cleanData[id] = {
            roomName: name,
            status: currentRoomState.status,
            // ถ้าห้องสกปรกให้บันทึกค่าตัวหนังสือที่ดึงได้ ถ้าห้องสะอาดให้เคลียร์เป็นค่าว่าง
            note: currentRoomState.status === 'dirty' ? actualNote : '',
            images: currentRoomState.status === 'dirty' ? currentRoomState.images : [] 
        };
    });

    const finalPayload = {
        date: targetDate,               
        inspector: savedUser,           
        updatedAt: new Date().toISOString(), 
        results: cleanData              
    };

    try {
        // บันทึกข้อมูลของวันนี้ (Upsert)
        await setDoc(doc(db, "daily_reports", targetDate), finalPayload);

        // -------------------------------------------------------------
        // ระบบทำลายข้อมูลเก่าอัตโนมัติ (Cleanup) หลังส่งข้อมูลเสร็จ
        // -------------------------------------------------------------
        hint.textContent = "🔄 กำลังตรวจสอบและเคลียร์ข้อมูลเก่าที่หมดอายุ...";
        
        // คำนวณวันตัดรอบ (cutoff) เป็นสตริง YYYY-MM-DD ตามเวลาท้องถิ่น
        // เทียบสตริงตรงๆ แทนการแปลงเป็น Date object เพื่อเลี่ยงปัญหาเรื่อง timezone
        // (new Date("YYYY-MM-DD") ตีความเป็นเที่ยงคืน UTC ทำให้คลาดเคลื่อนจากเวลาไทยได้)
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 7); // ย้อนหลัง 7 วัน
        const cutoffStr =
            `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;

        const reportsRef = collection(db, "daily_reports");
        const querySnapshot = await getDocs(reportsRef);
        
        let deletedCount = 0;

        // ใช้ for...of ร่วมกับ await เพื่อให้ระบบทำงานประสานเวลากันได้อย่างถูกต้องแม่นยำ
        for (const reportDoc of querySnapshot.docs) {
            const reportData = reportDoc.data();
            const reportDateStr = reportData.date; // เก็บเป็น "YYYY-MM-DD" อยู่แล้ว

            // ข้ามเอกสารที่ไม่มีฟิลด์ date หรือรูปแบบผิดปกติ กันลบพลาด
            if (!reportDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(reportDateStr)) continue;

            // เทียบสตริงตรงๆ ได้เลย เพราะรูปแบบ YYYY-MM-DD เรียงตามเวลาอยู่แล้ว
            if (reportDateStr < cutoffStr) {
                await deleteDoc(doc(db, "daily_reports", reportDoc.id));
                deletedCount++;
                console.log(`🧹 ลบข้อมูลหมดอายุของวันที่ ${reportDoc.id} เรียบร้อย`);
            }
        }

        if (deletedCount > 0) {
            hint.textContent = `✨ บันทึกผลตรวจสำเร็จ! และเคลียร์ห้องที่หมดอายุ 1 สัปดาห์แล้ว (${deletedCount} วัน)`;
        } else {
            hint.textContent = "✨ บันทึกผลการตรวจเวรเรียบร้อยแล้ว!";
        }
        hint.className = "text-center text-sm text-emerald-500 font-bold mt-3";
        
    } catch (error) {
        console.error("เกิดข้อผิดพลาด:", error);
        hint.textContent = "❌ เกิดข้อผิดพลาดในการเซฟข้อมูลหรือเคลียร์ประวัติเก่า";
        hint.className = "text-center text-sm text-rose-500 font-bold mt-3";
    } finally {
        // ปลดล็อกปุ่มให้กดบันทึกใหม่ได้ปกติ
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
          บันทึกผลทั้งหมด`;
    }
});