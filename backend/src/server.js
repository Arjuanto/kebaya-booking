for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`Variabel lingkungan ${name} belum diisi`);
    process.exit(1);
  }
}

const { createApp } = require('./app');
const { mlHealthy } = require('./ml');

const port = process.env.PORT || 3000;
createApp().listen(port, () => {
  console.log(`Backend jalan di http://localhost:${port}/api/v1`);
  // Kontrak 5: Render menidurkan layanan model setelah 15 menit tanpa request, jadi dipanggil tiap 10 menit
  // selama backend hidup. mlHealthy tidak pernah melempar error.
  mlHealthy();
  setInterval(mlHealthy, 10 * 60 * 1000);
});
