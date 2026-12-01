-- ==========================================================
-- DATABASE: rekomendasi_menu_harian_db
-- Dibuat berdasarkan struktur kode PHP aplikasi Menu Harian
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `rekomendasi_menu_harian_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `rekomendasi_menu_harian_db`;

-- Nonaktifkan pengecekan foreign key sementara untuk clean import
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `rekomendasi_harian`;
DROP TABLE IF EXISTS `pantangan_pengguna`;
DROP TABLE IF EXISTS `menu_bahan`;
DROP TABLE IF EXISTS `menu`;
DROP TABLE IF EXISTS `bahan`;
DROP TABLE IF EXISTS `kategori_menu`;
DROP TABLE IF EXISTS `pengguna`;

-- ----------------------------------------------------------
-- 1. Tabel `kategori_menu`
-- ----------------------------------------------------------
CREATE TABLE `kategori_menu` (
  `id_kategori` INT AUTO_INCREMENT PRIMARY KEY,
  `nama_kategori` VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 2. Tabel `bahan`
-- ----------------------------------------------------------
CREATE TABLE `bahan` (
  `id_bahan` INT AUTO_INCREMENT PRIMARY KEY,
  `nama_bahan` VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 3. Tabel `pengguna`
-- ----------------------------------------------------------
CREATE TABLE `pengguna` (
  `id_pengguna` INT AUTO_INCREMENT PRIMARY KEY,
  `nama_pengguna` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL UNIQUE,
  `jenis_kelamin` ENUM('L', 'P') NOT NULL,
  `tanggal_lahir` DATE NOT NULL,
  `berat_badan` DECIMAL(5,2) NOT NULL,
  `tinggi_badan` DECIMAL(5,2) NOT NULL,
  `tingkat_aktivitas` ENUM('Ringan', 'Sedang', 'Berat') NOT NULL DEFAULT 'Sedang',
  `kebutuhan_kalori` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 4. Tabel `menu`
-- ----------------------------------------------------------
CREATE TABLE `menu` (
  `id_menu` INT AUTO_INCREMENT PRIMARY KEY,
  `id_kategori` INT NOT NULL,
  `nama_menu` VARCHAR(120) NOT NULL,
  `kalori` INT NOT NULL,
  `protein` DECIMAL(6,1) NOT NULL DEFAULT 0.0,
  `karbohidrat` DECIMAL(6,1) NOT NULL DEFAULT 0.0,
  `lemak` DECIMAL(6,1) NOT NULL DEFAULT 0.0,
  `harga_estimasi` INT NOT NULL DEFAULT 0,
  `waktu_masak` INT NOT NULL DEFAULT 0,
  CONSTRAINT `fk_menu_kategori` FOREIGN KEY (`id_kategori`) REFERENCES `kategori_menu`(`id_kategori`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 5. Tabel `menu_bahan` (Relasi Many-to-Many Menu & Bahan)
-- ----------------------------------------------------------
CREATE TABLE `menu_bahan` (
  `id_menu` INT NOT NULL,
  `id_bahan` INT NOT NULL,
  PRIMARY KEY (`id_menu`, `id_bahan`),
  CONSTRAINT `fk_mb_menu` FOREIGN KEY (`id_menu`) REFERENCES `menu`(`id_menu`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mb_bahan` FOREIGN KEY (`id_bahan`) REFERENCES `bahan`(`id_bahan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 6. Tabel `pantangan_pengguna`
-- ----------------------------------------------------------
CREATE TABLE `pantangan_pengguna` (
  `id_pengguna` INT NOT NULL,
  `id_bahan` INT NOT NULL,
  `alasan` ENUM('Alergi', 'Tidak suka', 'Vegetarian') NOT NULL DEFAULT 'Alergi',
  PRIMARY KEY (`id_pengguna`, `id_bahan`),
  CONSTRAINT `fk_pp_pengguna` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna`(`id_pengguna`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pp_bahan` FOREIGN KEY (`id_bahan`) REFERENCES `bahan`(`id_bahan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 7. Tabel `rekomendasi_harian`
-- ----------------------------------------------------------
CREATE TABLE `rekomendasi_harian` (
  `id_rekomendasi` INT AUTO_INCREMENT PRIMARY KEY,
  `id_pengguna` INT NOT NULL,
  `id_menu` INT NOT NULL,
  `tanggal` DATE NOT NULL,
  `waktu_makan` ENUM('Sarapan', 'Makan Siang', 'Makan Malam', 'Camilan') NOT NULL,
  `skor_kecocokan` DECIMAL(5,1) NOT NULL DEFAULT 0.0,
  `status` ENUM('Disarankan', 'Dipilih', 'Dilewati') NOT NULL DEFAULT 'Disarankan',
  `rating` TINYINT NULL DEFAULT NULL,
  CONSTRAINT `fk_rek_pengguna` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna`(`id_pengguna`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rek_menu` FOREIGN KEY (`id_menu`) REFERENCES `menu`(`id_menu`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================================
-- DATA AWAL (SEEDER) AGAR APLIKASI LANGSUNG SIAP DIPAKAI
-- ==========================================================

-- Kategori Menu (Wajib sesuai query di index.php & rekomendasi.php)
INSERT INTO `kategori_menu` (`id_kategori`, `nama_kategori`) VALUES
(1, 'Sarapan'),
(2, 'Makan Siang'),
(3, 'Makan Malam'),
(4, 'Camilan');

-- Daftar Bahan Makanan
INSERT INTO `bahan` (`id_bahan`, `nama_bahan`) VALUES
(1, 'Telur'),
(2, 'Dada Ayam'),
(3, 'Nasi Putih'),
(4, 'Nasi Merah'),
(5, 'Oatmeal'),
(6, 'Susu Sapi'),
(7, 'Pisang'),
(8, 'Udang'),
(9, 'Kacang Tanah'),
(10, 'Tahu'),
(11, 'Tempe'),
(12, 'Brokoli'),
(13, 'Ikan Salmon'),
(14, 'Roti Gandum'),
(15, 'Alpukat'),
(16, 'Daging Sapi');

-- Contoh Pengguna
INSERT INTO `pengguna` (`id_pengguna`, `nama_pengguna`, `email`, `jenis_kelamin`, `tanggal_lahir`, `berat_badan`, `tinggi_badan`, `tingkat_aktivitas`, `kebutuhan_kalori`) VALUES
(1, 'Budi Santoso', 'budi@example.com', 'L', '1998-05-14', 70.00, 172.00, 'Sedang', 2250),
(2, 'Siti Aminah', 'siti@example.com', 'P', '2000-09-21', 55.00, 160.00, 'Ringan', 1750);

-- Daftar Menu Sehat
INSERT INTO `menu` (`id_menu`, `id_kategori`, `nama_menu`, `kalori`, `protein`, `karbohidrat`, `lemak`, `harga_estimasi`, `waktu_masak`) VALUES
-- Sarapan (Kategori 1)
(1, 1, 'Oatmeal Pisang & Susu', 420, 14.5, 68.0, 9.0, 15000, 10),
(2, 1, 'Roti Gandum Telur Orak-Arik & Alpukat', 480, 20.0, 42.0, 24.0, 20000, 12),
(3, 1, 'Bubur Ayam Kampung Tanpa Santan', 390, 22.0, 52.0, 8.5, 14000, 15),

-- Makan Siang (Kategori 2)
(4, 2, 'Nasi Merah Dada Ayam Panggang & Brokoli', 650, 45.0, 72.0, 16.0, 28000, 25),
(5, 2, 'Nasi Putih Tumis Udang & Sayur Bening', 610, 38.0, 76.0, 14.0, 32000, 20),
(6, 2, 'Gado-Gado Tahu Tempe Telur Rebus', 580, 26.0, 55.0, 26.0, 18000, 15),

-- Makan Malam (Kategori 3)
(7, 3, 'Salmon Panggang & Brokoli Kukus', 520, 40.0, 18.0, 30.0, 45000, 20),
(8, 3, 'Sup Daging Sapi & Sayuran', 490, 34.0, 35.0, 22.0, 30000, 35),
(9, 3, 'Pepes Tahu Tempe & Tumis Kangkung', 410, 24.0, 38.0, 16.0, 16000, 25),

-- Camilan (Kategori 4)
(10, 4, 'Smoothie Pisang & Susu Rendah Lemak', 210, 8.5, 36.0, 3.5, 12000, 5),
(11, 4, 'Roti Gandum Selai Kacang', 240, 9.0, 28.0, 10.5, 10000, 5),
(12, 4, 'Alpukat Kocok Madu', 220, 3.0, 22.0, 15.0, 13000, 5);

-- Relasi Bahan pada Setiap Menu
INSERT INTO `menu_bahan` (`id_menu`, `id_bahan`) VALUES
(1, 5), (1, 6), (1, 7),
(2, 1), (2, 14), (2, 15),
(3, 2), (3, 3),
(4, 2), (4, 4), (4, 12),
(5, 3), (5, 8), (5, 12),
(6, 1), (6, 9), (6, 10), (6, 11),
(7, 12), (7, 13),
(8, 16),
(9, 10), (9, 11),
(10, 6), (10, 7),
(11, 9), (11, 14),
(12, 15);

-- Contoh Pantangan Pengguna (Siti alergi Udang & Kacang Tanah)
INSERT INTO `pantangan_pengguna` (`id_pengguna`, `id_bahan`, `alasan`) VALUES
(2, 8, 'Alergi'),
(2, 9, 'Alergi');

-- Contoh Riwayat Rekomendasi Harian
INSERT INTO `rekomendasi_harian` (`id_pengguna`, `id_menu`, `tanggal`, `waktu_makan`, `skor_kecocokan`, `status`, `rating`) VALUES
(1, 2, CURDATE(), 'Sarapan', 85.3, 'Dipilih', 5),
(1, 4, CURDATE(), 'Makan Siang', 82.5, 'Dipilih', 5),
(1, 7, CURDATE(), 'Makan Malam', 77.0, 'Disarankan', 4),
(1, 11, CURDATE(), 'Camilan', 93.3, 'Dipilih', 4);
