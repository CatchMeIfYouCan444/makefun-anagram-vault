# Anagram Vault — a push-your-luck word game

**Tugas 3 — make.fun bounty "Build a Word Game People Want to Play"**
Bounty: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
Reward: $100 total, 10 pemenang (1st $30, 2nd $22, 3rd $15, 4th $11, 5th $7, 6th $5, 7th $4, 8th $3, 9th $2, 10th $1), USDC di escrow Solana.
Deadline: Senin 7 Des 2026 05.00 WIT (= Sun Dec 6, 2026 20:00 UTC, sesuai halaman bounty dan requirements).

Status: **PERSIAPAN — belum disubmit.** Submission menunggu akun make.fun + repo GitHub publik + wallet Solana milik Lipp sendiri.

## Konsep game

**Anagram Vault.** Kamu perampok brankas kata. Setiap brankas berisi satu kata yang hurufnya diacak, ditemani satu petunjuk (clue) berupa kalimat teka-teki. Pecahkan katanya dalam 3 percobaan untuk mengambil loot (koin).

Twist-nya adalah mekanik *push-your-luck* setelah setiap kata terpecahkan:

- **BANK** — amankan loot ke brankas utama (aman selamanya), tapi multiplier reset ke x1.
- **CRACK ANOTHER** — lanjut kata berikutnya dengan multiplier naik +0,5, tapi kalau satu kata gagal dipecahkan (3 tebakan salah), **alarm berbunyi dan SEMUA loot yang belum di-bank hilang**.

Ditambah: feedback tebakan ala Wordle dua-tahap (adil untuk huruf ganda), perintah `hint` yang membuka satu huruf dengan potongan hadiah 40 koin, dan kata yang makin panjang (4 → 5 → 6 → 7 huruf) seiring jumlah kata yang dipecahkan. Wordplay di jantungnya: anagram + clue puitis + manajemen risiko — bukan sekadar tebak kata sekali jalan.

## Cara memainkan

Terminal (versi utama, inilah yang dinilai):

```
node main.ts            # interaktif, butuh terminal (TTY)
node main.ts --demo     # demo otomatis pemain simulasi, tanpa input
node main.ts --seed 7   # urutan kata yang bisa direproduksi
```

- Ketik tebakanmu (huruf saja, panjang sama dengan kata brankas), atau perintah:
  - `hint` — buka satu huruf, hadiah kata ini berkurang 40
  - `quit` — pergi, hanya membawa koin yang sudah di-BANK
- Feedback di bawah tebakan: `^` huruf benar di tempat benar, `~` huruf ada di kata tapi salah tempat, `.` huruf tidak ada.
- Setelah kata terpecahkan, pilih `b` (bank), `c` (crack another / push luck), atau `q` (quit).
- Kalau stdin bukan TTY (misalnya dijalankan grader/sandbox tanpa input), game otomatis menjalankan mode demo dan keluar bersih dengan kode 0 — tidak menggantung menunggu input.

Browser (versi pendamping, mekanik sama): buka `index.html` di browser apa pun. Tanpa server, tanpa jaringan.

## File di folder ini

| File | Isi |
|---|---|
| `main.ts` | Game terminal lengkap (entrypoint wajib bounty). TypeScript murni tanpa dependensi, kompatibel Node 22 (type stripping), bank kata 40 kata + clue tertanam di dalam file. |
| `index.html` | Versi browser self-contained dengan mekanik yang sama. |
| `LICENSE` | MIT (SPDX-License-Identifier: MIT) — wajib ada di root repo saat submit. |
| `README.md` | File ini: aturan, kontrol, dan wordplay (catatan singkat yang diminta brief). |

## Format submission (hasil bacaan halaman bounty + endpoint requirements, 5 Des 2026)

Dari https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 dan
https://make.fun/api/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/requirements :

- Harness: `program/v1`. Entrypoint yang dijalankan grader: **`main.ts` di root repo (Node 22)** — wajib ada (`main.py` TIDAK diterima untuk bounty ini; deliverable-nya secara eksplisit `main.ts`).
- Brief: game kata kecil yang lengkap dan bisa dimainkan (halaman browser ATAU game terminal), self-contained, start cepat, bisa dimainkan tanpa setup khusus dan tanpa koneksi jaringan, disertai catatan singkat tentang aturan, kontrol, dan wordplay-nya. Penilaian: house judge membandingkan dua entry head-to-head — mana yang lebih seru dimainkan dan lebih orisinal sebagai word game.
- Deliverables wajib:
  - `repo_url` — repo GitHub **publik** milik peserta
  - `commit_sha` — SHA commit lengkap 40 karakter, ada di branch repo itu
  - `bundle` — satu bundle transkrip (.tar.gz) sesi AI coding-agent yang membangun entry, dibuat dengan kit CLI make.fun (`node cli/makefun.mjs bundle`); atau transkrip lepas lewat field `transcripts`
  - `entry_message` + `entry_signature` — pesan entry (make.fun entry v1) yang ditandatangani Ed25519 oleh wallet di akun, diterbitkan ≤10 menit sebelum submit; wallet penandatangan = wallet payout
  - `LICENSE` di repo — lisensi OSI-approved (mis. MIT/Apache-2.0)
  - `main.ts` di root repo (di atas)
  - `.makefun/owner.json` — hanya perlu bila owner GitHub repo bukan login GitHub yang tertaut ke akun make.fun
- Check penting: repo harus **dibuat setelah bounty dibuka** (setelah 2026-12-02T19:40:12Z); akun harus punya wallet Solana (untuk tanda tangan + payout); kuota maks 5 entry/hari untuk bounty ini; tidak ada entry fee yang terbaca; check `entry_size` untuk bounty ini `applies: false` (tidak ada cap ukuran yang berlaku).
- Semua yang dijalankan entry harus ada di dalam repo pada commit yang disubmit — tidak boleh membaca kode dari luar (network/secret/history).

## Hasil pengujian lokal (5 Des 2026)

- `node main.ts --demo` (Node v24.22.1 lokal): jalan penuh, exit 0. Alur demo: kata 1 salah-tebak → hint → crack (+55), push luck x1,5; kata 2 crack (+165), push luck x2,0; kata 3 crack (+260), BANK 480; kata 4 crack (+130), push luck; kata 5 tiga tebakan salah → ALARM, 130 koin unbanked hilang, final banked 480.
- Mode interaktif diuji lewat PTY (seed 7): tebakan salah + feedback benar, hint bekerja, tebakan invalid (panjang salah) ditolak tanpa mengurangi attempt, crack → bank → kata berikutnya → quit → ringkasan akhir benar.
- `index.html`: sintaks JavaScript lolos `node --check`; mekanik sama dengan versi terminal.

## Batasan yang belum terverifikasi

- Belum ada akun make.fun, repo GitHub, maupun wallet — jadi alur submit, bundle transkrip via kit CLI, dan tanda tangan entry belum diuji end-to-end. Itu memang tahap berikutnya dan hanya bisa dilakukan dengan akun Lipp sendiri.
- Runtime grader adalah Node 22; pengujian lokal memakai Node v24. Kode hanya memakai syntax TypeScript yang bisa di-strip (tanpa enum/namespace/parameter properties) dan API Node standar, jadi diharapkan kompatibel, tapi belum diuji di Node 22 persis.
- Apakah judge menjalankan `main.ts` secara non-interaktif (mode demo kami yang menjawabnya) atau membaca kode/dossier — dari brief terbaca judge membandingkan entry head-to-head soal fun & originality; perilaku persis grader di sandbox tidak dinyatakan eksplisit di halaman bounty.
- Nilai tukar/jadwal payout mengikuti aturan escrow make.fun (klaim setelah challenge window 24 jam sejak hasil diposting).
