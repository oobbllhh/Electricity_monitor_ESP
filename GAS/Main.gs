//Main.gs

/**
 * Преобразует миллисекунды в читаемую строку (ч. мин.)
 */
function formatDuration(ms) {
  if (ms < 0) return "0 мин.";
  const totalMinutes = Math.floor(ms / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0) {
    return `${hours} ч. ${minutes} мин.`;
  }
  return `${minutes} мин.`;
}

// ... doPost и logTableState остаются без изменений ...
function logTableState(sheet) {
  try {
    const lastRow = sheet.getLastRow();
    const rangeToRead = lastRow >= 3 ? 2 : (lastRow >= 2 ? 1 : 0);
    if (rangeToRead > 0) {
      const data = sheet.getRange(2, 1, rangeToRead, 4).getDisplayValues();
      data.forEach((row, index) => {
        console.log(`Snapshot Row ${index + 2}: Вкл[${row[0]}] Выкл[${row[1]}] Длительность[${row[2]}] Отсутствие[${row[3]}]`);
      });
    } else {
      console.log("Snapshot: Таблица пуста");
    }
  } catch (e) {
    console.warn("Ошибка при создании снимка таблицы: " + e);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(15000)) return ContentService.createTextOutput("Error: Lock timeout");

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    
    let data;
    try { data = JSON.parse(e.postData.contents); } 
    catch (err) { throw "Invalid JSON"; }
    
    const bootTimeDate = new Date(data.boot_time * 1000);
    const now = new Date();
    
    const formattedBootTime = Utilities.formatDate(bootTimeDate, TIMEZONE, DATE_FORMAT);
    const formattedNow = Utilities.formatDate(now, TIMEZONE, DATE_FORMAT);

    const lastRow = sheet.getLastRow();
    let firstEntryBootTime = "";
    if (lastRow > 1) {
      firstEntryBootTime = sheet.getRange(2, 1).getDisplayValue().trim();
    }

    // --- СЦЕНАРИЙ 1: СВЕТ ЕСТЬ (ОБНОВЛЕНИЕ) ---
    if (lastRow > 1 && firstEntryBootTime === formattedBootTime) {
      const duration = (now.getTime() - bootTimeDate.getTime()) / (1000 * 60 * 60 * 24);
      const newRowData = [formattedNow, duration, 0];
      sheet.getRange(2, 2, 1, 3).setValues([newRowData]);
    } 
    // --- СЦЕНАРИЙ 2: СВЕТ ДАЛИ (НОВАЯ СЕССИЯ) ---
    else {
      let absenceMs = 0;
      let absenceDays = 0;

      if (lastRow > 1) {
        const prevOffStr = sheet.getRange(2, 2).getDisplayValue().trim();
        const prevOffDate = Utilities.parseDate(prevOffStr, TIMEZONE, DATE_FORMAT);
        if (prevOffDate) {
          absenceMs = bootTimeDate.getTime() - prevOffDate.getTime();
          if (absenceMs < 0) absenceMs = 0;
          absenceDays = absenceMs / (1000 * 60 * 60 * 24);
        }
      }

      sheet.insertRowBefore(2);
      const duration = (now.getTime() - bootTimeDate.getTime()) / (1000 * 60 * 60 * 24);
      const newRowData = [formattedBootTime, formattedNow, duration, 0];
      sheet.getRange(2, 1, 1, 4).setValues([newRowData]);
      
      if (lastRow > 1) {
         sheet.getRange(3, 4).setValue(absenceDays);
      }

      // УВЕДОМЛЕНИЕ О ВКЛЮЧЕНИИ
      if (absenceMs > 60000) {
        const niceDuration = formatDuration(absenceMs);
        const msg = `🟢 <b>Электроэнергия восстановлена!</b>\n` +
                    `Время: ${formattedBootTime}\n` +
                    `Отсутствовал: <b>${niceDuration}</b>`;
        sendTelegramMessage(msg);
      }
    }

    lock.releaseLock();
    return ContentService.createTextOutput("Success");
    
  } catch (f) {
    console.error("Critical error:", f.toString());
    if (lock) lock.releaseLock();
    return ContentService.createTextOutput("Error: " + f.toString());
  }
}