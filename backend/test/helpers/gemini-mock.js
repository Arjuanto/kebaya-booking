// Gemini palsu untuk tes: menggantikan fetch hanya untuk alamat generativelanguage.googleapis.com.
// Request lain (tes ke server backend, layanan model palsu) tetap memakai fetch asli, jadi kode produksi
// tidak butuh variabel khusus tes untuk alamat Gemini.
//
// Pakai:
//   const gemini = geminiMock();
//   before(() => gemini.start());
//   after(() => gemini.stop());
//   gemini.reply = () => [429, { error: { ... } }]; // [status, body], atau 'hang' supaya tidak pernah membalas
//   gemini.requests; // [{ url, apiKey, body }] yang diterima
//   gemini.reset(); // kosongkan requests, kembali ke jawaban bawaan (500)
const GEMINI = 'https://generativelanguage.googleapis.com/';

// Respons generateContent yang berhasil, dengan field yang sama seperti respons Gemini sungguhan.
const answer = (text) => ({
  candidates: [{ content: { parts: [{ text }], role: 'model' }, finishReason: 'STOP', index: 0 }],
  usageMetadata: { promptTokenCount: 714, candidatesTokenCount: 120, totalTokenCount: 834 },
  modelVersion: 'gemini-uji',
  responseId: 'respons-uji',
});

// Jawaban bawaan sengaja gagal, supaya tes yang lupa mengatur reply tidak lolos diam-diam.
const unset = () => [500, { error: { code: 500, message: 'Gemini palsu belum diatur', status: 'INTERNAL' } }];

function geminiMock() {
  const realFetch = globalThis.fetch;
  const gemini = {
    requests: [],
    reply: unset,
    reset() {
      gemini.requests = [];
      gemini.reply = unset;
    },
    start() {
      globalThis.fetch = async (url, init = {}) => {
        if (!String(url).startsWith(GEMINI)) return realFetch(url, init);
        gemini.requests.push({
          url: String(url),
          apiKey: new Headers(init.headers).get('x-goog-api-key'),
          body: JSON.parse(init.body),
        });
        const reply = gemini.reply();
        // Seperti server yang tidak membalas: selesai hanya jika request dibatalkan lewat signal.
        if (reply === 'hang') return new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
        return new Response(JSON.stringify(reply[1]), { status: reply[0], headers: { 'content-type': 'application/json' } });
      };
    },
    stop() {
      globalThis.fetch = realFetch;
    },
  };
  return gemini;
}

// Isi bagian DATA di prompt yang dikirim ke Gemini (docs/ai-summary.md bagian 3).
const sentData = (request) => {
  const text = request.body.contents[0].parts[0].text;
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
};

module.exports = { geminiMock, answer, sentData };
