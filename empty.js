importScripts('utils.js');
var isPersistentCreated = false;

// Функция для генерации UUID
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

chrome.runtime.onInstalled.addListener(function() {
    console.log('Расширение установлено, инициализируем хранилище...');
    
    chrome.storage.sync.set({
        refreshRate: 20,
        refreshRateMax: 30,
        treshold: 50,
        priorityWords: [
            "внедрение",
            "настройка CRM",
            "лицензия",
            "CRM",
            "автоматизация",
            "оцифровка",
            "воронка продаж",
            "контроль",
            "количество сотрудников",
            "численность сотрудников",
            "коробочная версия",
            "оптимизация",
            "интеграция",
            "миграция данных",
            "обучение персонала",
            "техподдержка",
            "аутсорсинг",
            "консалтинг"
        ],
        stopWords: [
            "консультация",
            "презентация",
            "сайт",
            "интернет магазин",
            "ресторан",
            "отель",
            "Helpdesk",
            "бесплатный тариф",
            "бесплатно",
            "демо",
            "пробная версия",
            "тест",
            "ознакомление",
            "информация",
            "справка"
        ],
        cities: [],
        cooldownEndDate: false,
        auth: { email: "", pass: "" },
        takenLeads: {},
        uuid: generateUUID(),
        perRunData: [],
        loggedIn: false,
        direction: "B24",
        sendReport: false,
        selectedSound: "ver1",
        started: false,
        send_feedback: false,
        restricted_dt: null,
        stats: {
            всегоЗаявок: 0,
            взятыхЗаявок: 0,
            пропущенныхЗаявок: 0,
            последнийЗапуск: null
        }
    }, function() {
        console.log('✅ Начальные настройки с фильтрами сохранены в хранилище');
    });
});

function init() {
    console.log('🔄 Инициализация расширения...');
    
    chrome.storage.sync.set({
        started: false,
        restricted_dt: null,
        takenLeads: {},
        perRunData: []
    }, function() {
        console.log('✅ Состояние расширения сброшено');
    });
}

chrome.runtime.onStartup.addListener(init);
chrome.runtime.onInstalled.addListener(init);

chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    console.log('📨 Получено сообщение в background:', request.type);
    
    if (request.type === 'launch') {
        console.log('🚀 Запускаем расширение...');
        chrome.storage.sync.set({ started: true });
        sendResponse({ success: true, message: 'Расширение запущено' });
    }
    else if (request.type === 'stop') {
        console.log('⏹️ Останавливаем расширение...');
        chrome.storage.sync.set({ started: false });
        sendResponse({ success: true, message: 'Расширение остановлено' });
    }
    else if (request.type === 'ping-inject') {
        console.log('🔍 Запрос на инъекцию контент-скрипта...');
        (async () => {
            try {
                let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                await chrome.tabs.sendMessage(tab.id, { type: 'ping-inject' });
            } catch (e) {
                console.log('Инъекция не найдена, пробуем внедрить скрипты', e);
                try {
                    let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['jquery-3.3.1.min.js', 'utils.js', 'app.js']
                    });
                    await chrome.tabs.sendMessage(tab.id, { type: 'ping-inject' });
                } catch (err) {
                    console.log('Ошибка при внедрении скриптов', err);
                }
            }
        })();
        if (typeof sendResponse === 'function') {
            try { sendResponse({ success: true, message: 'Инъекция инициирована' }); } catch (_) {}
        }
    }
});

let schedulerInterval = null;

function startScheduler() {
    if (schedulerInterval) {
        console.log('⚠️ Планировщик уже запущен');
        return;
    }
    
    console.log('⏰ Запускаем планировщик...');
    
    // Устанавливаем флаг запуска
    chrome.storage.sync.set({ started: true });
    
    // Планировщик будет работать через content script
    schedulerInterval = setInterval(() => {
        console.log('⏰ Планировщик активен, проверяем состояние...');
        // Основная логика выполняется в content script
    }, 60000); // Проверяем каждую минуту
}

function stopScheduler() {
    if (schedulerInterval) {
        console.log('⏹️ Останавливаем планировщик...');
        clearInterval(schedulerInterval);
        schedulerInterval = null;
    }
    
    // Сбрасываем флаг запуска
    chrome.storage.sync.set({ started: false });
}

console.log('✅ Background script загружен и готов к работе');