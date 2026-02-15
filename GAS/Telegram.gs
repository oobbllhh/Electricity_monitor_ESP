//Telegram.gs

/**
 * Отправляет сообщение в Telegram бот.
 */
function sendTelegramMessage(text) {
  const url = `https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`;
  
  const payload = {
    "method": "post",
    "contentType": "application/json",
    "payload": JSON.stringify({
      "chat_id": TG_CHAT_ID,
      "text": text,
      "parse_mode": "HTML"
    }),
    "muteHttpExceptions": true
  };

  try {
    const response = UrlFetchApp.fetch(url, payload);
    console.log("Telegram Response: " + response.getContentText());
  } catch (e) {
    console.error("Ошибка при отправке в Telegram: " + e.toString());
  }
}