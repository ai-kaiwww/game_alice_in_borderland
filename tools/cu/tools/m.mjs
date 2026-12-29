import fs from 'fs';const ids=process.argv[2].split(',');const bot=fs.readFileSync('bot.js','utf8');
const S=[{ev:"localStorage.clear();app.new();0"},{w:500},{ev:bot},...ids.map(i=>({ev:`sim('${i}')`}))];fs.writeFileSync(process.argv[3],JSON.stringify(S));
