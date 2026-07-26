// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-analytics.js";

// คราวนี้เราจะใช้ Firestore ด้วย ให้เพิ่มบรรทัดนี้ต่อท้ายลงไปด้วยครับ
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA7Ls_h2ommvdzdZJ0e58D39nBBFwfmKEU",
  authDomain: "cleancheck-59632.firebaseapp.com",
  projectId: "cleancheck-59632",
  storageBucket: "cleancheck-59632.firebasestorage.app",
  messagingSenderId: "20153686163",
  appId: "1:20153686163:web:6b9c52a9445b0cf0e1dc6",
  measurementId: "G-NRD0F5HSBR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// เปิดใช้งาน Firestore ในโปรเจกต์คอมพิวเตอร์ของเรา
const db = getFirestore(app);

// ส่งออกตัวแปร db เพื่อให้ไฟล์อื่นดึงเอาฐานข้อมูลไปใช้ได้
export { db };