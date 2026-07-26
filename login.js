// 1. ดึงท่อเชื่อมฐานข้อมูลและเครื่องมือค้นหามาเตรียมพร้อม
import { db } from "./firebase.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// 2. ดักจับตอนกดปุ่มเข้าสู่ระบบ
document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); 

    // ดึงสิ่งที่ผู้ใช้กรอกบนหน้าเว็บมาเก็บในตัวแปร
    const usernameInput = document.getElementById("StudentIDNumber").value.trim();
    const passwordInput = document.getElementById("password").value.trim();

    try {
        // [ขั้นตอนใหม่] 3. สั่งให้ระบบเดินไปที่ตู้ "users" เพื่อหาคนที่มี studentId ตรงกับที่กรอก
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("studentId", "==", usernameInput));
        
        // บรรทัดนี้คือสั่งให้วิ่งไปหยิบเอกสารลงมาจริง ๆ
        const querySnapshot = await getDocs(q);

        // 4. เช็คว่าเจอเลขประจำตัวนักเรียนนี้บนคลาวด์ไหม?
        if (querySnapshot.empty) {
            // ถ้าตู้ว่างเปล่า (empty) แปลว่าหาเลขนี้ไม่เจอเลย
            document.getElementById("message").innerHTML = "<span class='text-red-600'>ไม่พบเลขประจำตัวนักเรียนนี้ในระบบ</span>";
            return; // สั่งให้หยุดทำงานทันที ไม่ต้องเช็กรหัสผ่านต่อ
        }

        // 5. ถ้าเจอเลขประจำตัว ให้ดึงข้อมูลข้างในมาเช็กรหัสผ่าน
        querySnapshot.forEach((doc) => {
            const userData = doc.data(); // .data() คือการแกะซองเอกสารออกมาดูข้อมูลข้างใน
            
            // เช็คว่ารหัสผ่านใน Firebase ตรงกับที่กรอกบนหน้าเว็บไหม
            if (userData.password === passwordInput) {
                
                // (แถม) จำชื่อคนล็อกอินไว้ในเครื่องหน่อย เอาไว้ไปใช้โชว์หน้าถัดไป
                localStorage.setItem("currentUser", userData.name);
                
                // สั่งให้วาร์ปไปหน้าบันทึกคะแนนตรวจเวร (check.html)
                window.location.href = "check.html";
            } else {
                document.getElementById("message").innerHTML = "<span class='text-red-500'>รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง</span>";
            }
        });

    } catch (error) {
        // หากระบบเชื่อมต่ออินเทอร์เน็ตไม่ได้ หรือมีอะไรพัง จะเด้งมาที่นี่
        console.error("เกิดข้อผิดพลาด:", error);
        alert("เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล");
    }
});