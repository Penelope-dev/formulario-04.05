// firebaseConfig.js - Configuração do Firebase com Realtime Database
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyB_FJIGbtpwNu_GGe8Ls4DWskQLP1ylVGk",
    authDomain: "formulario-5adc3.firebaseapp.com",
    databaseURL: "https://formulario-5adc3-default-rtdb.firebaseio.com",
    projectId: "formulario-5adc3",
    storageBucket: "formulario-5adc3.firebasestorage.app",
    messagingSenderId: "337042544676",
    appId: "1:337042544676:web:8b98dcc002b654937460b1"
};

let db;
try {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    console.log("✅ Firebase Realtime Database conectado!");
} catch (error) {
    console.error("❌ Erro ao conectar Firebase:", error);
}

export { db };