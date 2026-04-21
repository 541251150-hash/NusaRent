// 1. Mengimpor library Firebase dari CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// 2. Konfigurasi Database (Gunakan punya Anda sendiri jika di VS Code)
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : { projectId: "demo-project" };
const appId = typeof __app_id !== 'undefined' ? __app_id : 'nusa-rent-v1';

// Mengaktifkan Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 3. Variabel penyimpan data sementara (State)
let currentUser = null;
let carsData = [];
let selectedCar = null;
let bookingDays = 1;

// 4. Mengambil elemen HTML menggunakan ID
const carsGrid = document.getElementById('cars-grid');
const loadingIndicator = document.getElementById('loading');
const searchLocationSelect = document.getElementById('search-location');
const displayLocation = document.getElementById('display-location');
const userStatus = document.getElementById('user-status');

const bookingModal = document.getElementById('booking-modal');
const modalCarName = document.getElementById('modal-car-name');
const modalLocation = document.getElementById('modal-location');
const modalDays = document.getElementById('modal-days');
const modalTotalPrice = document.getElementById('modal-total-price');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

// Memunculkan semua ikon lucide di HTML
lucide.createIcons();

// Fungsi mengubah angka menjadi format Rupiah
const formatIDR = (price) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(price);
};

// Event: Saat pilihan lokasi diubah, teks lokasi ikut berubah
searchLocationSelect.addEventListener('change', (e) => {
    displayLocation.textContent = e.target.value;
});

// 5. Autentikasi Pengguna Otomatis
const initAuth = async () => {
    try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(auth, __initial_auth_token);
        } else {
            await signInAnonymously(auth); // Login sebagai tamu anonim
        }
    } catch (error) {
        console.error("Auth error:", error);
        showToast("Gagal terhubung ke server database.");
    }
};
initAuth();

// Mengecek apakah login berhasil
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        userStatus.textContent = `User: ${user.uid.substring(0,5)}...`;
        loadCarsData(); // Menarik data dari database jika berhasil login
    }
});

// 6. Mengambil Data Daftar Mobil dari Firestore
function loadCarsData() {
    if (!currentUser) return;

    const carsCollectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'cars');
    
    onSnapshot(carsCollectionRef, (snapshot) => {
        if (snapshot.empty) {
            seedDatabase(carsCollectionRef); // Isi otomatis jika database kosong
        } else {
            carsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderCars(); // Render/tampilkan ke HTML
        }
    }, (error) => {
        console.error("Firestore read error:", error);
        if (loadingIndicator) loadingIndicator.innerHTML = 'Gagal memuat data.';
    });
}

// 7. Menulis kode HTML secara dinamis untuk setiap mobil
function renderCars() {
    if (!loadingIndicator || !carsGrid) return;
    
    loadingIndicator.classList.add('hidden'); 
    carsGrid.classList.remove('hidden');      
    carsGrid.innerHTML = '';                  

    carsData.forEach((car, index) => {
        const carCard = `
            <div class="group bg-white rounded-[32px] overflow-hidden border border-slate-100 hover:shadow-2xl transition-all duration-500 flex flex-col">
                <div class="h-60 relative overflow-hidden bg-slate-100">
                    <img src="${car.imageUrl}" alt="${car.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" onerror="this.src='https://via.placeholder.com/500x300?text=Foto+Mobil'">
                    <div class="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">${car.category}</div>
                </div>
                <div class="p-8 flex-1 flex flex-col justify-between">
                    <div>
                        <h3 class="text-xl font-black mb-2">${car.name}</h3>
                        <div class="flex space-x-4 mb-6 text-slate-500 text-sm font-bold">
                            <span class="flex items-center"><i data-lucide="user" class="w-4 h-4 mr-1 text-blue-600"></i> ${car.seats} Kursi</span>
                            <span class="flex items-center"><i data-lucide="settings" class="w-4 h-4 mr-1 text-blue-600"></i> ${car.transmission}</span>
                        </div>
                    </div>
                    <div class="flex items-center justify-between border-t border-slate-100 pt-4 mt-auto">
                        <div>
                            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mulai dari</p>
                            <p class="text-xl font-black text-blue-600">${formatIDR(car.price)}<span class="text-xs text-slate-400 font-bold">/hr</span></p>
                        </div>
                        <button onclick="window.openModal(${index})" class="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-600 transition-colors">SEWA</button>
                    </div>
                </div>
            </div>
        `;
        carsGrid.innerHTML += carCard; 
    });

    lucide.createIcons();
}

// ==========================================
// FUNGSI POP-UP MODAL (Export ke Window)
// ==========================================

window.openModal = (carIndex) => {
    selectedCar = carsData[carIndex];
    bookingDays = 1;
    
    modalCarName.textContent = selectedCar.name;
    modalLocation.textContent = searchLocationSelect.value;
    window.updateDays(0); 

    bookingModal.classList.remove('hidden');
    bookingModal.classList.add('flex');
    setTimeout(() => { bookingModal.classList.remove('opacity-0'); }, 10);
};

window.closeModal = () => {
    bookingModal.classList.add('hidden');
    bookingModal.classList.remove('flex');
    selectedCar = null;
};

window.updateDays = (change) => {
    const newDays = bookingDays + change;
    if (newDays >= 1) {
        bookingDays = newDays;
        modalDays.textContent = `${bookingDays} Hari`;
        modalTotalPrice.textContent = formatIDR(selectedCar.price * bookingDays);
    }
};

window.confirmBooking = async () => {
    if (!currentUser || !selectedCar) return;

    try {
        const userBookingsRef = collection(db, 'artifacts', appId, 'users', currentUser.uid, 'bookings');
        await addDoc(userBookingsRef, {
            carName: selectedCar.name,
            location: searchLocationSelect.value,
            days: bookingDays,
            totalPrice: selectedCar.price * bookingDays,
            status: 'Menunggu Konfirmasi',
            bookingDate: serverTimestamp()
        });

        window.closeModal();
        showToast("Booking berhasil tersimpan di sistem!");
    } catch (error) {
        console.error("Error booking:", error);
        showToast("Gagal melakukan booking.");
    }
};

// Fungsi menampilkan Toast (Notifikasi)
function showToast(message) {
    if(!toastMessage || !toast) return;
    toastMessage.textContent = message;
    toast.classList.remove('opacity-0', 'translate-y-4', 'pointer-events-none');
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-4', 'pointer-events-none');
    }, 3000);
}

// ==========================================
// DATA DEFAULT
// ==========================================
const defaultCars = [
    { name: "Toyota Avanza Facelift", category: "MPV", transmission: "Automatic", seats: 7, price: 350000, imageUrl: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=500&q=80" },
    { name: "Honda Brio RS", category: "City Car", transmission: "Automatic", seats: 5, price: 300000, imageUrl: "https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=500&q=80" },
    { name: "Mitsubishi Xpander Ultimate", category: "MPV", transmission: "Automatic", seats: 7, price: 450000, imageUrl: "https://images.unsplash.com/photo-1619682817481-e994891cd1f5?w=500&q=80" },
    { name: "Toyota Innova Zenix", category: "Premium MPV", transmission: "Automatic", seats: 7, price: 750000, imageUrl: "https://images.unsplash.com/photo-1550355291-bbee04a92027?w=500&q=80" },
    { name: "Toyota Fortuner GR Sport", category: "Luxury SUV", transmission: "Automatic", seats: 7, price: 1200000, imageUrl: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&q=80" },
    { name: "Toyota Alphard Transformer", category: "VVIP", transmission: "Automatic", seats: 7, price: 2500000, imageUrl: "https://images.unsplash.com/photo-1616455579100-2ceaa4eb2d37?w=500&q=80" }
];

async function seedDatabase(collectionRef) {
    try {
        for (const car of defaultCars) {
            await addDoc(collectionRef, { ...car, createdAt: serverTimestamp() });
        }
        console.log("Database awal berhasil dibuat");
    } catch (error) {
        console.error("Error seeding:", error);
    }
}