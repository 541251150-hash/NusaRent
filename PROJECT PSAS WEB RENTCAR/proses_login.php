<?php
// Memulai sesi untuk menyimpan data login user
session_start();

// Memanggil file koneksi
include 'koneksi.php';

// Menangkap data yang dikirim dari form login.html
$email = $_POST['email'];
$password = $_POST['password'];

// Mengamankan input dari SQL Injection
$email = mysqli_real_escape_string($conn, $email);
$password = mysqli_real_escape_string($conn, $password);

// CATATAN: Untuk keamanan nyata, gunakan password_hash() & password_verify()
// Namun untuk tahap belajar awal, kita cek teks biasa atau MD5.
$password_md5 = md5($password); // Misal password di database disimpan dengan MD5

// Query untuk mencocokkan email dan password
$query = "SELECT * FROM users WHERE email='$email' AND password='$password_md5'";
$result = mysqli_query($conn, $query);

// Mengecek apakah ada data yang cocok (lebih dari 0 baris)
if (mysqli_num_rows($result) > 0) {
    // Jika benar, ambil data user tersebut
    $data_user = mysqli_fetch_assoc($result);
    
    // Menyimpan data ke dalam Session
    $_SESSION['status_login'] = true;
    $_SESSION['user_id'] = $data_user['id'];
    $_SESSION['user_name'] = $data_user['nama'];
    
    // Arahkan ke halaman utama (index.html atau index.php)
    header("Location: index.html");
    exit();
} else {
    // Jika salah, kembalikan ke halaman login dengan pesan alert
    echo "<script>
            alert('Email atau Password salah!');
            window.location.href='login.html';
          </script>";
}
?>