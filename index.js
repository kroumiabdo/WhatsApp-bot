const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const { exec } = require('child_process');
const express = require('express');
const app = express();
app.get('/', (req,res)=> res.send('Bot khdam!'));
app.listen(process.env.PORT || 3000);
async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth');
    const sock = makeWASocket({ logger: pino({level:'silent'}), auth: state, printQRInTerminal: false });
    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            const code = await sock.requestPairingCode('212600000000');
            console.log('PAIRING CODE DYALK:', code);
        }, 3000);
    }
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const videoMsg = msg.message.videoMessage;
        if (videoMsg) {
            await sock.sendMessage(from, { text: 'واخا، كنقاد ليك الستيكر بالصوت... ⏳' });
            const stream = await sock.downloadMediaMessage(msg);
            fs.writeFileSync('video.mp4', stream);
            exec(`ffmpeg -y -i video.mp4 -vcodec libwebp -filter:v fps=fps=12 -lossless 0 -q:v 50 -loop 0 -an sticker.webp`, () => {
                exec(`ffmpeg -y -i video.mp4 -vn -c:a libmp3lame sound.mp3`, async () => {
                    await sock.sendMessage(from, { sticker: fs.readFileSync('sticker.webp') });
                    await sock.sendMessage(from, { audio: fs.readFileSync('sound.mp3'), mimetype: 'audio/mp4', ptt: true });
                });
            });
        }
    });
}
start();
