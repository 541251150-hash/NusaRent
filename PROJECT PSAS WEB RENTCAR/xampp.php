<?php
// Konfigurasi Database XAMPP default
$host       = "localhost";
$username   = "root"; // Username default XAMPP
$password   = "";     // Password default XAMPP biasanya kosong
$database   = "nusarent_db"; // Nama database Anda di phpMyAdmin

// Membuat koneksi
$conn = mysqli_connect($host, $username, $password, $database);

// Mengecek koneksi
if (!$conn) {
    die("Koneksi ke database gagal: " . mysqli_connect_error());
}
?>