// Автоматический поиск заявок с настраиваемыми интервалами
let refreshTimer = null;
let isRunning = false;

// Функция для запуска автоматического поиска
function startAutoSearch() {
    if (isRunning) {
        console.log('🔄 Автопоиск уже запущен');
        return;
    }
    
    console.log('🚀 Запускаем автоматический поиск заявок...');
    isRunning = true;
    
    // Запускаем первый поиск сразу
    scheduleNextSearch();
}

// Функция для планирования следующего поиска
function scheduleNextSearch() {
    if (!isRunning) {
        console.log('⏹️ Автопоиск остановлен, не планируем следующий поиск');
        return;
    }
    
    // Получаем настройки из хранилища
    chrome.storage.sync.get(['refreshRate', 'started'], function(syncData) {
        if (syncData.started !== true) {
            console.log('⏹️ Флаг started=false, не запускаем поиск');
            stopAutoSearch();
            return;
        }
        const minInterval = (syncData.refreshRate || 30) * 1000; // Минимальный интервал в миллисекундах
        const maxInterval = minInterval * 2; // Максимальный интервал (в 2 раза больше минимального)
        
        // Генерируем случайный интервал между минимальным и максимальным
        const interval = Math.floor(Math.random() * (maxInterval - minInterval + 1)) + minInterval;
        
        console.log(`⏰ Следующий поиск через ${Math.round(interval / 1000)} секунд (${Math.round(minInterval / 1000)}-${Math.round(maxInterval / 1000)} сек)`);
        
        // Устанавливаем таймер
        refreshTimer = setTimeout(() => {
            if (isRunning) {
                console.log('🔍 Выполняем автоматический поиск...');
                
                // Отправляем сообщение для запуска поиска
                chrome.runtime.sendMessage({ type: "ping-inject" });
                
                // Планируем следующий поиск
                scheduleNextSearch();
            }
        }, interval);
    });
}

// Функция для остановки автоматического поиска
function stopAutoSearch() {
    if (!isRunning) {
        console.log('⏹️ Автопоиск уже остановлен');
        return;
    }
    
    console.log('⏹️ Останавливаем автоматический поиск...');
    isRunning = false;
    
    // Очищаем таймер
    if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
        console.log('⏹️ Таймер очищен');
    }
}

// Обработчик сообщений от runtime
function RuntimeMessageHandler(request, sender, sendResponse) {
    console.log('📨 Получено сообщение в stayAwake:', request.type);
    
    if (request.type === 'start-auto-search') {
        startAutoSearch();
        sendResponse({ success: true, message: 'Автопоиск запущен' });
    }
    else if (request.type === 'stop-auto-search') {
        stopAutoSearch();
        sendResponse({ success: true, message: 'Автопоиск остановлен' });
    }
    else if (request.type === 'get-status') {
        sendResponse({ 
            isRunning: isRunning, 
            nextSearchIn: refreshTimer ? 'активен' : 'не активен' 
        });
    }
}

// Слушаем сообщения от runtime
chrome.runtime.onMessage.addListener(RuntimeMessageHandler);

// Реагируем на изменения флага started
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.started) {
        if (changes.started.newValue === true) {
            startAutoSearch();
        } else {
            stopAutoSearch();
        }
    }
});

// Автоматически запускаем поиск при загрузке страницы, если started=true
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 Страница загружена');
    
    // Небольшая задержка для полной загрузки страницы
    setTimeout(() => {
        chrome.storage.sync.get(['started'], ({ started }) => {
            if (started === true) {
                console.log('▶️ Флаг started=true, запускаем автопоиск');
                startAutoSearch();
            } else {
                console.log('⏸️ Флаг started=false, автопоиск не запускаем');
            }
        });
    }, 2000);
});

// Очистка при выгрузке страницы
window.addEventListener('beforeunload', function() {
    console.log('🧹 Очищаем ресурсы перед выгрузкой страницы...');
    stopAutoSearch();
});

// Обработка видимости страницы (пауза при скрытии)
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        console.log('👁️ Страница скрыта, приостанавливаем автопоиск...');
        // Можно добавить логику для паузы при скрытии страницы
    } else {
        console.log('👁️ Страница снова видна, возобновляем автопоиск...');
        // Можно добавить логику для возобновления
    }
});

console.log('✅ StayAwake скрипт загружен и готов к работе');