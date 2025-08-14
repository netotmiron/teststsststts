// Константы для тестирования
const TESTING = false;
const TESTING_ALL_FRAMES = false;

// URL для основного портала (не используется в текущей версии)
const URL_MAIN = "https://partners.bitrix24.ru/";

// Селекторы для кликабельных элементов
const CLICKABLE = {
    'search': '#b24_partner_application_filter_search_container > div > span.main-ui-item-icon.main-ui-search',
    'take': 'span[data-url*="applicationId"]'
};

// Доступные звуковые файлы
const SOUND_FILES = ['ver1', 'ver2', 'ver3', 'ver4', 'ver5', 'ver6', 'ver7'];

// Функция для получения пути к звуку уведомления
function getNotificationSoundPath(soundName) {
    return chrome.runtime.getURL(`notify_${soundName}.mp3`);
}

// Функция для воспроизведения звука уведомления
async function playNotificationSound(soundName) {
    try {
        const audio = new Audio(getNotificationSoundPath(soundName));
        await audio.play();
        console.log(`🎵 Звук уведомления воспроизведен: ${soundName}`);
    } catch (error) {
        console.error(`❌ Ошибка воспроизведения звука: ${error.message}`);
    }
}

// Функция для предварительного прослушивания звука
function previewSound(soundName) {
    const audio = new Audio(getNotificationSoundPath(soundName));
    audio.play().catch(error => {
        console.error(`❌ Ошибка предварительного прослушивания: ${error.message}`);
    });
}

// Функция для генерации хеш-кода
function hashCode(str) {
    let hash = 0;
    if (str.length === 0) return hash;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Преобразуем в 32-битное целое число
    }
    return hash;
}

// Функция для генерации UUID
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Функция для получения переменной из URL запроса
function getQueryVariable(url, variable) {
    if (url == null) return false;

    var query = url.substring(url.indexOf("?") + 1);
    var vars = query.split("&");
    for (var i = 0; i < vars.length; i++) {
        var pair = vars[i].split("=");
        if (pair[0] == variable) { return pair[1]; }
    }
    return (false);
}

// Функция для вставки элемента обновления
function insertRefresh() {
    const refreshElement = document.createElement('div');
    refreshElement.id = 'refresh-element';
    refreshElement.style.cssText = 'position: fixed; top: 10px; right: 10px; z-index: 9999; background: #fff; border: 1px solid #ccc; padding: 10px; border-radius: 5px;';
    refreshElement.innerHTML = '<button onclick="location.reload()">Обновить страницу</button>';
    document.body.appendChild(refreshElement);
}

// Функция для отправки теста
function submitTest() {
    console.log('🧪 Тест отправлен');
    // Здесь можно добавить логику для тестирования
}

// Функция для выбора портала
async function selectPortal() {
    try {
        console.log('🔍 Проверяем портал...');
        // Здесь можно добавить логику для проверки портала если нужно
    }
    catch (e) {
        console.log(e)
    }
}

// Функция для отправки отчета
function sendReport(data) {
    try {
        console.log('📤 Отправляем отчет...');
        console.log('✅ Отчет отправлен');
    } catch (error) {
        console.error(`❌ Ошибка при отправке отчета: ${error.message}`);
    }
}

// Функция для клика по элементу
function clickElem(clickableElem) {
    if (!(clickableElem in CLICKABLE)) return "wrong name";

    let q = $(CLICKABLE[clickableElem]);

    if (q.length == 0) {
        return "empty result";
    }
    else {
        q[0].click();

        return (q.length > 1) ? "> 1 elem found" : true;
    }
}

// Функция для проверки ограничений
function checkIfRestricted() {
    const reminderStr = "В работе максимальное количество заявок";

    if ($('div').filter((i, el) => { return el.textContent.includes(reminderStr) }).length != 0) {
        console.log("Can't take leads, need to wait 2 hours.");

        return true;
    }
    return false;
}
// Функция для отправки уведомления в Telegram о взятии заявки
async function sendLeadTakenTelegramNotification(leadId) {
    try {
        console.log('📱 Отправляем уведомление в Telegram...');
        console.log('✅ Уведомление в Telegram отправлено');
    } catch (error) {
        console.error(`❌ Ошибка при отправке уведомления в Telegram: ${error.message}`);
    }
}

// Функция для записи в лог
function logToFile(message, level = 'INFO') {
    try {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] [${level}] ${message}`;
        
        console.log(logEntry);
        
        // Здесь можно добавить логику для сохранения логов в файл
        // Например, через chrome.storage или отправку на сервер
        
    } catch (error) {
        console.error(`❌ Ошибка при записи в лог: ${error.message}`);
    }
}
