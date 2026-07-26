// ==========================================
// 1. เชื่อมต่อตู้คลาวด์ Firebase
// ==========================================
import { db } from "./firebase.js";
import { 
    doc, 
    getDoc, 
    collection, 
    query, 
    orderBy, 
    limit, 
    getDocs 
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const reportDateInput = document.getElementById('reportDate');
const roomGrid = document.getElementById('roomGrid');
const inspectorNameEl = document.getElementById('inspectorName');
const updateTimeEl = document.getElementById('updateTime');

// องค์ประกอบแถบสรุปผล
const summaryCountEl = document.getElementById('summaryCount');
const summaryBarEl = document.getElementById('summaryBar');
const cleanCountEl = document.getElementById('cleanCount');
const issueCountEl = document.getElementById('issueCount');

// โซนควบคุมเปิดปิดการแสดงผลสถานะต่าง ๆ
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const contentArea = document.getElementById('contentArea');
const metaSection = document.getElementById('metaSection');

// รายชื่อห้องเรียนทั้งหมด 12 ห้องเรียน
const rooms = ["1/1","1/2","2/1","2/2","3/1","3/2","4/1","4/2","5/1","5/2","6/1","6/2"];

// ฟังก์ชันแปลงชื่อห้องเรียนเรียนเป็น ID (เช่น "1/1" -> "r1-1")
function roomId(name){ 
    return 'r' + name.replace('/', '-'); 
}

// ==========================================
// 2. โหลดข้อมูล "วันล่าสุด" อัตโนมัติในตอนแรกสุด
// ==========================================
async function loadLatestReport() {
    showLoading(true);
    try {
        const reportsRef = collection(db, "daily_reports");
        // คิวรี่เรียงข้อมูลตามวันที่จากล่าสุดลงไป (Desc) จำกัดเอาแค่ใบเดียว (limit: 1)
        const q = query(reportsRef, orderBy("date", "desc"), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            // กรณีทั้งฐานข้อมูลยังไม่มีรายงานส่งเลยแม้แต่วันเดียว
            showEmptyState(true);
            return;
        }

        // หยิบใบแรกสุดขึ้นมาแสดงผล
        querySnapshot.forEach((latestDoc) => {
            const data = latestDoc.data();
            reportDateInput.value = data.date; // ปรับตัวรับวันที่ปฏิทินให้ตรงกับข้อมูลล่าสุด
            renderReportData(data);
        });

    } catch (error) {
        console.error("เกิดข้อผิดพลาดในการโหลดผลวันล่าสุด:", error);
        showEmptyState(true);
    }
}

// ==========================================
// 3. ดึงข้อมูลประวัติเฉพาะวันที่ที่ผู้ใช้ต้องการ
// ==========================================
async function fetchReportByDate(targetDate) {
    showLoading(true);
    try {
        // เจาะจงหาเอกสารจากวันที่ เช่น doc(db, "daily_reports", "2026-07-10")
        const docRef = doc(db, "daily_reports", targetDate);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            // เจอรหัสประวัติวันนั้น นำมาขึ้นรูปการ์ด
            renderReportData(docSnap.data());
        } else {
            // ไม่พบข้อมูลวันที่เลือก หรือระบบพึ่งสั่งเคลียร์ Auto Cleanup เกิน 7 วัน
            showEmptyState(true);
        }
    } catch (error) {
        console.error("เกิดข้อผิดพลาดในการเรียกดูรายงานตามวันที่:", error);
        showEmptyState(true);
    }
}

// ==========================================
// 4. ฟังก์ชันขึ้นโครงร่างเรนเดอร์ข้อมูลขึ้นบนหน้าจอ
// ==========================================
function renderReportData(data) {
    showLoading(false);
    showEmptyState(false);

    // อัปเดตข้อมูลผู้เข้าตรวจ และ เวลาเซฟข้อมูลจริง
    inspectorNameEl.textContent = data.inspector || "ไม่ระบุผู้ตรวจ";
    
    if (data.updatedAt) {
        const dateObj = new Date(data.updatedAt);
        updateTimeEl.textContent = dateObj.toLocaleString('th-TH', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }) + " น.";
    } else {
        updateTimeEl.textContent = "ไม่ระบุเวลา";
    }

    const results = data.results || {};

    // นับจำนวนห้องที่ผ่าน/ไม่ผ่าน เพื่ออัปเดตแถบสรุปผล
    let cleanTotal = 0;
    rooms.forEach(name => {
        const roomData = results[roomId(name)] || { status: 'clean' };
        if (roomData.status === 'clean') cleanTotal++;
    });
    const issueTotal = rooms.length - cleanTotal;
    const percentClean = Math.round((cleanTotal / rooms.length) * 100);

    summaryCountEl.textContent = `${cleanTotal}/${rooms.length}`;
    summaryBarEl.style.width = percentClean + '%';
    cleanCountEl.textContent = cleanTotal;
    issueCountEl.textContent = issueTotal;

    // วาดกล่องประเมินทั้ง 12 ห้องเรียนลงบนหน้าจอ (ปรับโหมด Read-Only สวยงาม)
    roomGrid.innerHTML = rooms.map(name => {
        const id = roomId(name);
        const roomData = results[id] || { status: 'clean', note: '', images: [] };
        const isClean = roomData.status === 'clean';

        return `
        <div class="room-card bg-white rounded-3xl border ${isClean ? 'border-emerald-200/70 bg-emerald-50/20' : 'border-red-200/70 bg-red-50/20'} p-4 sm:p-5 flex flex-col gap-3.5 sm:gap-4 shadow-sm shadow-blue-100/40">
            
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <span class="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-black text-sm sm:text-base border shadow-sm shrink-0 ${
                        isClean 
                        ? 'bg-gradient-to-br from-emerald-50 to-blue-50 text-emerald-600 border-emerald-100/70' 
                        : 'bg-gradient-to-br from-red-50 to-orange-50 text-red-500 border-red-100/70'
                    }">${name}</span>
                    <div>
                        <p class="font-extrabold text-blue-950 text-sm tracking-wide">ห้องเรียน ม.${name}</p>
                        <span class="status-pill mt-1 text-xs font-bold rounded-full px-2 py-0.5 ${isClean ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50'}">
                            <span>${isClean ? '✨' : '❌'}</span>
                            ${isClean ? 'ผ่านการตรวจความสะอาด' : 'พบจุดที่ไม่สะอาด'}
                        </span>
                    </div>
                </div>
            </div>

            ${!isClean ? `
                <div class="flex flex-col gap-3 pt-3.5 border-t border-dashed border-blue-100">
                    <div>
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">เหตุผลและจุดบกพร่อง</span>
                        <p class="text-xs font-semibold text-slate-700 mt-1 pl-1 border-l-2 border-red-400 bg-red-50/40 py-1.5 px-2 rounded-r-md">${roomData.note || 'ไม่ได้ระบุเหตุผลเพิ่มเติม'}</p>
                    </div>

                    ${roomData.images && roomData.images.length > 0 ? `
                        <div>
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">ภาพหลักฐานที่แนบมา (${roomData.images.length} รูป)</span>
                            <div class="grid grid-cols-3 gap-2">
                                ${roomData.images.map(img => `
                                    <div class="aspect-square rounded-xl overflow-hidden border border-blue-100 shadow-sm cursor-pointer active:scale-95 hover:scale-105 transition-transform" onclick="window.open('${img.dataUrl}', '_blank')">
                                        <img src="${img.dataUrl}" alt="${img.name}" class="w-full h-full object-cover">
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
        `;
    }).join('');
}

// ==========================================
// 5. ระบบควบคุมความเคลื่อนไหวสถานะหน้าจอ (Helper)
// ==========================================
function showLoading(show) {
    if (show) {
        loadingState.classList.remove('hidden');
        contentArea.classList.add('hidden');
        metaSection.classList.add('hidden');
        metaSection.classList.remove('flex');
        emptyState.classList.add('hidden');
    } else {
        loadingState.classList.add('hidden');
    }
}

function showEmptyState(show) {
    if (show) {
        emptyState.classList.remove('hidden');
        contentArea.classList.add('hidden');
        metaSection.classList.add('hidden');
        metaSection.classList.remove('flex');
        loadingState.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        contentArea.classList.remove('hidden');
        metaSection.classList.remove('hidden');
        metaSection.classList.add('flex');
    }
}

// ==========================================
// 6. ดักจับปฏิทินปัดวันที่เปลี่ยน
// ==========================================
reportDateInput.addEventListener('change', (e) => {
    const selectedDate = e.target.value;
    if (selectedDate) {
        fetchReportByDate(selectedDate);
    }
});

// เริ่มต้นทำงาน: ดึงประวัติรายงานล่าสุดมาโชว์ทันทีเมื่อโหลดหน้าเว็บสำเร็จ
loadLatestReport();