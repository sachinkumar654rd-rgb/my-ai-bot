const { Telegraf } = require('telegraf');
const axios = require('axios');
const express = require('express');

// --- यहाँ अपनी डिटेल्स बदलें ---
const BOT_TOKEN = '8649303563:AAEhRZguDMRGjICRZQxMlJa5bhJkossHJlg'; // यहाँ अपना टेलीग्राम टोकन डालें
const GROUP_ID = '-1007076980574';    // यहाँ अपनी ग्रुप ID डालें (उदा: -1001234567)
// -----------------------------

const bot = new Telegraf(BOT_TOKEN);
const API_URL = "https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json";

let lastSavedIssue = ""; 
let currentPrediction = null;

// Match Level चेक करने वाला लॉजिक
function analyzeDeep(data) {
    if (data.length < 30) return null;
    const currentSeq = data.slice(0, 10).map(h => parseInt(h.number));
    
    for (let L = 9; L >= 3; L--) {
        const pattern = currentSeq.slice(0, L);
        for (let i = 1; i < data.length - L; i++) {
            let match = true;
            for (let j = 0; j < L; j++) {
                if (parseInt(data[i + j].number) !== pattern[j]) { match = false; break; }
            }
            if (match) {
                const predictedNum = parseInt(data[i - 1].number);
                return { pred: predictedNum >= 5 ? "BIG" : "SMALL", lvl: L };
            }
        }
    }
    return { pred: currentSeq[0] >= 5 ? "SMALL" : "BIG", lvl: "Trend" };
}

async function startTracking() {
    try {
        const response = await axios.get(`${API_URL}?pageSize=50&r=${Math.random()}`);
        const list = response.data.data.list;
        const latest = list[0];

        if (latest.issueNumber !== lastSavedIssue) {
            // पिछला रिजल्ट ग्रुप में भेजें (HISTORY LOG)
            if (currentPrediction && currentPrediction.issue === latest.issueNumber) {
                const actualSize = parseInt(latest.number) >= 5 ? "BIG" : "SMALL";
                const isWin = currentPrediction.pick === actualSize;
                const resultText = `📊 *RESULT LOG: #${latest.issueNumber.slice(-4)}*\n━━━━━━━━━━━━━━━━━━\n🔢 Num: \`${latest.number}\`\n🎯 Res: *${actualSize}*\n🏆 Status: ${isWin ? "✅ WIN" : "❌ LOSS"}\n━━━━━━━━━━━━━━━━━━`;
                await bot.telegram.sendMessage(GROUP_ID, resultText, { parse_mode: 'Markdown' });
            }

            // नया सिग्नल और Match Level भेजें
            lastSavedIssue = latest.issueNumber;
            const ai = analyzeDeep(list);
            const nextIssue = (BigInt(latest.issueNumber) + 1n).toString();
            currentPrediction = { issue: nextIssue, pick: ai.pred };

            const signalText = `🚀 *V16.9 NEXT SIGNAL*\n━━━━━━━━━━━━━━━━━━\n🆔 Period: \`#${nextIssue.slice(-4)}\`\n🎯 Prediction: *${ai.pred}*\n📊 Match Level: \`${ai.lvl}\`\n━━━━━━━━━━━━━━━━━━`;
            await bot.telegram.sendMessage(GROUP_ID, signalText, { parse_mode: 'Markdown' });
        }
    } catch (e) { console.log("Updating..."); }
}

const app = express();
app.get('/', (req, res) => res.send('Bot Alive!'));
app.listen(process.env.PORT || 3000);

setInterval(startTracking, 5000);
bot.launch();
