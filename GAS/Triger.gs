/**
 * Функция для проверки "зависания" времени последнего Heartbeat.
 */
function checkHeartbeatTimeout() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  const lock = LockService.getScriptLock();

  try {
    if (!lock.tryLock(5000)) return;

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    const now = new Date();
    const lastOffStr = sheet.getRange(2, 2).getDisplayValue().trim();
    const lastOffDate = Utilities.parseDate(lastOffStr, TIMEZONE, DATE_FORMAT);

    if (!lastOffDate) return;

    const diffMs = now.getTime() - lastOffDate.getTime();
    const diffMinutes = diffMs / (1000 * 60);

    // 1. Проверяем, что сигнала нет больше 4 минут
    if (diffMinutes > 4) {
      
      // 2. Получаем значение как число. 
      // Если там дата 1899 года, Number() превратит её в 0 или очень маленькое число.
      // Но надежнее всего проверить именно отображаемое значение или привести к числу.
      const currentAbsenceRaw = sheet.getRange(2, 4).getValue();
      
      // Преобразуем в число. Если это дата "ноль", она станет 0. 
      // Если это пустая строка, она станет 0.
      const currentAbsenceNum = Number(currentAbsenceRaw);

      // 3. УСЛОВИЕ ОТПРАВКИ: 
      // Отправляем, только если значение меньше погрешности (например, меньше 1 секунды)
      if (currentAbsenceNum === -2209161600000 || currentAbsenceNum === 0) {
         const msg = `🔴 <b>Электроэнергия отключена!</b>\n` +
                     `Последний сигнал: ${lastOffStr}`;
         sendTelegramMessage(msg);
         console.log("Отправлено уведомление об отключении.");
         
         // Сразу записываем микро-значение, чтобы следующий триггер через 5 минут 
         // увидел, что ячейка уже не "ноль", даже если запись основного значения сорвется.
         sheet.getRange(2, 4).setValue(0.00001); 
      }

      // 4. Обновляем счетчик отсутствия (записываем реальные дни)
      const absenceDays = diffMs / (1000 * 60 * 60 * 24);
      sheet.getRange(2, 4).setValue(absenceDays);
      
      console.log(`Тайм-аут зафиксирован. Значение в D2 обновлено.`);
    }

    lock.releaseLock();
  } catch (e) {
    console.error("Ошибка в checkHeartbeatTimeout: " + e.toString());
    if (lock) lock.releaseLock();
  }
}

/**
 * Создание триггера (настройки сохранены: раз в 5 минут)
 */
function createTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => {
    if (t.getHandlerFunction() === 'checkHeartbeatTimeout') ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('checkHeartbeatTimeout')
    .timeBased()
    .everyMinutes(5) 
    .create();
    
  console.log("Триггер успешно создан.");
}