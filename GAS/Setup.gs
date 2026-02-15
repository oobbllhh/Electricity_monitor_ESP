// Setap.gs

/**
 * Сервисная функция для настройки оформления листа.
 * Устанавливает заголовки, форматы, ширину колонок и закрепление строк.
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  
  // Если листа нет — создаем его
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // 1. Установка заголовков (Строка 1)
  const headers = [["Включено", "Выключено", "Длительность", "Отсутствие"]];
  sheet.getRange(1, 1, 1, 4).setValues(headers);
  
  // Стиль заголовков: жирный шрифт, белый текст на темном фоне, центрирование
  sheet.getRange("A1:D1")
    .setFontWeight("bold")
    .setFontColor("#FFFFFF")
    .setBackground("#444444")
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  // 2. Закрепление первой строки (чтобы заголовки не уезжали при скролле)
  sheet.setFrozenRows(1);

  // 3. Установка ширины столбцов
  sheet.setColumnWidth(1, 110); // Включено
  sheet.setColumnWidth(2, 110); // Выключено
  sheet.setColumnWidth(3, 100); // Длительность
  sheet.setColumnWidth(4, 100); // Отсутствие

  // 4. Форматирование ячеек
  // Колонки A и B: Дата и время
  sheet.getRange("A2:B").setNumberFormat(DATE_FORMAT);
  
  // Колонки C и D: Длительность (длительность в Google Sheets позволяет видеть часы > 24)
  // Формат [h]:mm:ss отображает разницу во времени красиво
  sheet.getRange("C2:D").setNumberFormat(DIFF_FORMAT);

  // Дополнительно: выравнивание данных
  sheet.getRange("A2:D").setHorizontalAlignment("right");

  // SpreadsheetApp.getUi().alert("Лист успешно оформлен!");
  console.log("Лист успешно оформлен!");

  sendTelegramMessage("Тестовое сообщение из меню Google Таблиц");
  createTrigger();
}